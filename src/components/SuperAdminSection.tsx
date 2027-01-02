import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Copy,
  ExternalLink,
  Film,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  UserX,
  Wifi,
} from "lucide-react";
import {
  AllowedUserRecord,
  AuthProvider,
  LocalUserRecord,
  SchoolRecord,
  UserRole,
} from "../types";
import {
  createAllowedUser,
  deleteAllowedUser,
  listAllowedUsers,
  MAX_EMAIL_LENGTH,
  MAX_NAMA_LENGTH,
  MAX_SCHOOL_ID_LENGTH,
  MAX_SCHOOL_NAME_LENGTH,
  normalizeEmail,
  normalizeSchoolId,
  updateAllowedUser,
} from "../utils/allowedUsers";
import {
  BOOTSTRAP_SUPER_ADMIN_EMAILS,
  GOOGLE_AUTH_AUDIENCE_URL,
  isBootstrapSuperAdminEmail,
} from "../utils/googleAuth";
import {
  deleteLocalUser,
  deleteSchool,
  listLocalUsers,
  listSchools,
  upsertLocalUser,
  upsertSchool,
} from "../utils/localAuth";
import {
  createStaffAccountFirestore,
  deleteSchoolFirestore,
  deleteStaffAccountFirestore,
  listSchoolsFirestore,
  listStaffAccountsFirestore,
  updateStaffAccountFirestore,
  upsertSchoolFirestore,
} from "../utils/firebaseStaff";
import { copyTextSafe, safeHttpsUrl } from "../utils/sanitize";
import { LenteraBrand } from "./LenteraBrand";
import { PresenceStatusBadge } from "./PresenceStatusBadge";
import {
  ALLOWED_BRAND_LOGO_MIMES,
  ALLOWED_LOADING_VIDEO_MIMES,
  DEFAULT_BRAND_LOGO_URL,
  DEFAULT_LOADING_VIDEO_URL,
  DEFAULT_SPLASH_VIDEO_URL,
  MAX_BRAND_LOGO_BYTES,
  MAX_LOADING_VIDEO_BYTES,
  useBrandLogo,
} from "../utils/brandLogo";

interface SuperAdminSectionProps {
  currentEmail: string;
  currentUsername?: string;
  currentRole: UserRole;
  currentSchoolId?: string;
  currentSchoolName?: string;
  authProvider: AuthProvider;
  getAuthToken: () => Promise<string | null>;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition";
const labelCls = "text-xs font-semibold text-muted";

function roleLabel(role: UserRole): string {
  if (role === "superadmin") return "SuperAdmin";
  if (role === "admin_sekolah") return "Admin Sekolah";
  if (role === "kepsek") return "Kepala Sekolah";
  return "Guru";
}

function roleColor(role: UserRole): string {
  if (role === "superadmin") return "text-amber-brand";
  if (role === "admin_sekolah") return "text-lime-brand";
  if (role === "kepsek") return "text-amber-300";
  return "text-sky-brand";
}

interface PresenceUserItem {
  accountKey: string;
  name: string;
  role: UserRole;
  schoolId: string;
  schoolName: string;
  provider: "google" | "local";
  email: string;
  username: string;
  status: "online" | "offline";
  isOnline: boolean;
  lastSeenMs: number;
  lastSeenAt: string;
  lastEventAt: string;
  idleMs: number | null;
}

interface PresenceSummary {
  onlineCount: number;
  offlineCount: number;
  totalCount: number;
}

function formatPresenceRelative(lastSeenMs: number, nowMs: number): string {
  if (!lastSeenMs) return "Belum ada data";
  const diffSec = Math.max(0, Math.floor((nowMs - lastSeenMs) / 1000));
  if (diffSec < 15) return "baru saja";
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} hari lalu`;
}

function formatPresenceTimestamp(iso: string): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
  } catch {
    return d.toLocaleString("id-ID");
  }
}

export const SuperAdminSection: React.FC<SuperAdminSectionProps> = ({
  currentEmail,
  currentUsername,
  currentRole,
  currentSchoolId = "",
  currentSchoolName = "",
  authProvider,
  getAuthToken,
  onNotify,
}) => {
  const isSuper = currentRole === "superadmin";
  const ownSchoolId = currentSchoolId.trim().toLowerCase();

  const {
    logoUrl,
    hasCustomLogo,
    updatedAt: logoUpdatedAt,
    updatedBy: logoUpdatedBy,
    loadingVideoUrl,
    hasCustomLoadingVideo,
    loadingVideoUpdatedAt,
    loadingVideoUpdatedBy,
    splashVideoUrl,
    hasCustomSplashVideo,
    splashVideoUpdatedAt,
    splashVideoUpdatedBy,
    uploadLogo,
    resetLogo,
    uploadLoadingVideo,
    resetLoadingVideo,
    uploadSplashVideo,
    resetSplashVideo,
  } = useBrandLogo();
  const [activeTab, setActiveTab] = useState<"schools" | "email" | "username" | "logo" | "presence">(
    isSuper ? (authProvider === "google" ? "email" : "username") : authProvider === "google" ? "email" : "username"
  );
  const [presenceUsers, setPresenceUsers] = useState<PresenceUserItem[]>([]);
  const [presenceSummary, setPresenceSummary] = useState<PresenceSummary>({
    onlineCount: 0,
    offlineCount: 0,
    totalCount: 0,
  });
  const [presenceServerTime, setPresenceServerTime] = useState<number>(Date.now());
  const [loadingPresence, setLoadingPresence] = useState(false);
  const [presenceError, setPresenceError] = useState("");
  const [presenceFilter, setPresenceFilter] = useState<"all" | "online" | "offline">("all");
  const [presenceSearch, setPresenceSearch] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [resettingLogo, setResettingLogo] = useState(false);
  const [confirmResetLogo, setConfirmResetLogo] = useState(false);
  const logoInputRef = React.useRef<HTMLInputElement | null>(null);

  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [resettingVideo, setResettingVideo] = useState(false);
  const [confirmResetVideo, setConfirmResetVideo] = useState(false);
  const videoInputRef = React.useRef<HTMLInputElement | null>(null);

  const [uploadingSplash, setUploadingSplash] = useState(false);
  const [resettingSplash, setResettingSplash] = useState(false);
  const [confirmResetSplash, setConfirmResetSplash] = useState(false);
  const splashInputRef = React.useRef<HTMLInputElement | null>(null);

  // Schools registry state (AI keys stay strictly in server Secrets / env)
  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [loadingSchools, setLoadingSchools] = useState(true);
  const [schoolLoadError, setSchoolLoadError] = useState("");
  const [schoolKeyStatusWarning, setSchoolKeyStatusWarning] = useState("");
  const [schoolKeyCheckDone, setSchoolKeyCheckDone] = useState(false);
  const [schoolIdInput, setSchoolIdInput] = useState("");
  const [schoolNameInput, setSchoolNameInput] = useState("");
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [savingSchool, setSavingSchool] = useState(false);
  const [confirmDeleteSchool, setConfirmDeleteSchool] = useState<string | null>(null);
  const [deletingSchool, setDeletingSchool] = useState<string | null>(null);

  // Google Email allowlist state
  const [emailUsers, setEmailUsers] = useState<AllowedUserRecord[]>([]);
  const [loadingEmails, setLoadingEmails] = useState(authProvider === "google");
  const [emailLoadError, setEmailLoadError] = useState("");
  const [emailSearch, setEmailSearch] = useState("");

  const [emailInput, setEmailInput] = useState("");
  const [emailNamaInput, setEmailNamaInput] = useState("");
  const [emailRoleInput, setEmailRoleInput] = useState<UserRole>("guru");
  const [emailSchoolIdInput, setEmailSchoolIdInput] = useState(isSuper ? "" : ownSchoolId);
  const [emailActiveInput, setEmailActiveInput] = useState(true);
  const [editingEmail, setEditingEmail] = useState<string | null>(null);
  const [savingEmail, setSavingEmail] = useState(false);
  const [togglingEmail, setTogglingEmail] = useState<string | null>(null);
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState<string | null>(null);
  const [deletingEmail, setDeletingEmail] = useState<string | null>(null);

  // Local Username/Password accounts state
  const [localUsers, setLocalUsers] = useState<LocalUserRecord[]>([]);
  const [loadingLocals, setLoadingLocals] = useState(true);
  const [localLoadError, setLocalLoadError] = useState("");
  const [localSearch, setLocalSearch] = useState("");

  const [uUsername, setUUsername] = useState("");
  const [uNama, setUNama] = useState("");
  const [uPassword, setUPassword] = useState("");
  const [uRole, setURole] = useState<UserRole>("guru");
  const [uSchoolId, setUSchoolId] = useState(isSuper ? "" : ownSchoolId);
  const [uActive, setUActive] = useState(true);
  const [editingUsername, setEditingUsername] = useState<string | null>(null);
  const [savingLocal, setSavingLocal] = useState(false);
  const [togglingUsername, setTogglingUsername] = useState<string | null>(null);
  const [confirmDeleteUsername, setConfirmDeleteUsername] = useState<string | null>(null);
  const [deletingUsername, setDeletingUsername] = useState<string | null>(null);

  const schoolNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of schools) {
      map.set(s.schoolId, s.schoolName);
    }
    if (ownSchoolId && currentSchoolName && !map.has(ownSchoolId)) {
      map.set(ownSchoolId, currentSchoolName);
    }
    return map;
  }, [schools, ownSchoolId, currentSchoolName]);

  const ownSchoolRecord = useMemo(
    () => schools.find((s) => s.schoolId === ownSchoolId) || null,
    [schools, ownSchoolId]
  );

  const loadSchoolsData = useCallback(async () => {
    setLoadingSchools(true);
    setSchoolLoadError("");
    setSchoolKeyStatusWarning("");
    setSchoolKeyCheckDone(false);
    try {
      const token = await getAuthToken();
      if (authProvider === "google") {
        const list = await listSchoolsFirestore(isSuper ? undefined : ownSchoolId);
        let geminiSet = new Set<string>();
        let groqSet = new Set<string>();
        let statusFetched = false;
        if (token) {
          try {
            const ksRes = await fetch("/api/admin/schools/key-status", {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (ksRes.ok) {
              const ksData = (await ksRes.json()) as {
                ok?: boolean;
                geminiEnvStatus?: "empty" | "ok" | "invalid_json";
                groqEnvStatus?: "empty" | "ok" | "invalid_json";
                geminiSchoolIds?: string[];
                groqSchoolIds?: string[];
              };
              if (ksData.ok) {
                statusFetched = true;
                if (Array.isArray(ksData.geminiSchoolIds)) {
                  geminiSet = new Set(ksData.geminiSchoolIds.map((s) => s.trim().toLowerCase()));
                }
                if (Array.isArray(ksData.groqSchoolIds)) {
                  groqSet = new Set(ksData.groqSchoolIds.map((s) => s.trim().toLowerCase()));
                }
                if (ksData.geminiEnvStatus === "invalid_json") {
                  setSchoolKeyStatusWarning(
                    "Format JSON pada Secret SCHOOL_GEMINI_KEYS_JSON tidak valid. Pastikan memakai tanda kutip ganda, contoh: {\"sdn-sukomoro-02\":\"API_KEY\"}."
                  );
                } else if (ksData.groqEnvStatus === "invalid_json") {
                  setSchoolKeyStatusWarning(
                    "Format JSON pada Secret SCHOOL_GROQ_KEYS_JSON tidak valid. Pastikan memakai tanda kutip ganda."
                  );
                }
              }
            }
          } catch {
            // Keep Firestore school list even if status check fails temporarily
          }
        }
        setSchoolKeyCheckDone(statusFetched);
        setSchools(
          list.map((s) => {
            const id = s.schoolId.trim().toLowerCase();
            return {
              ...s,
              hasCustomGeminiKey: geminiSet.has(id),
              hasCustomGroqKey: groqSet.has(id),
            };
          })
        );
        return;
      }
      if (!token) {
        setSchoolLoadError("Sesi login berakhir. Silakan masuk ulang.");
        return;
      }
      const list = await listSchools(token);
      setSchoolKeyCheckDone(true);
      setSchools(list);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal memuat daftar sekolah.";
      setSchoolLoadError(
        raw.startsWith("{")
          ? "Gagal memuat daftar sekolah dari Firestore. Pastikan rules Firestore terbaru sudah di-publish."
          : raw
      );
    } finally {
      setLoadingSchools(false);
    }
  }, [authProvider, isSuper, ownSchoolId, getAuthToken]);

  const loadEmails = useCallback(async () => {
    if (authProvider !== "google") {
      setLoadingEmails(false);
      return;
    }
    setLoadingEmails(true);
    setEmailLoadError("");
    try {
      const list = await listAllowedUsers(isSuper ? undefined : ownSchoolId);
      setEmailUsers(list);
    } catch {
      setEmailLoadError("Gagal memuat daftar email Google. Silakan muat ulang halaman.");
    } finally {
      setLoadingEmails(false);
    }
  }, [authProvider, isSuper, ownSchoolId]);

  const loadLocals = useCallback(async () => {
    setLoadingLocals(true);
    setLocalLoadError("");
    try {
      if (authProvider === "google") {
        const list = await listStaffAccountsFirestore(isSuper ? undefined : ownSchoolId);
        setLocalUsers(list);
        return;
      }
      const token = await getAuthToken();
      if (!token) {
        setLocalLoadError("Sesi login berakhir. Silakan masuk ulang.");
        return;
      }
      const list = await listLocalUsers(token);
      setLocalUsers(list);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal memuat daftar akun username.";
      setLocalLoadError(
        raw.startsWith("{")
          ? "Gagal memuat akun username dari Firestore. Pastikan rules Firestore terbaru sudah di-publish."
          : raw
      );
    } finally {
      setLoadingLocals(false);
    }
  }, [authProvider, isSuper, ownSchoolId, getAuthToken]);

  const loadPresence = useCallback(
    async (silent = false) => {
      if (!isSuper) return;
      if (!silent) setLoadingPresence(true);
      setPresenceError("");
      try {
        const token = await getAuthToken();
        if (!token) {
          setPresenceError("Sesi login berakhir. Silakan masuk ulang.");
          return;
        }
        const res = await fetch("/api/admin/presence", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          serverTime?: number;
          summary?: PresenceSummary;
          users?: PresenceUserItem[];
        };
        if (!res.ok || !data.ok) {
          throw new Error(data.error || "Gagal memuat status online pengguna.");
        }
        setPresenceUsers(Array.isArray(data.users) ? data.users : []);
        setPresenceSummary(
          data.summary || {
            onlineCount: 0,
            offlineCount: 0,
            totalCount: 0,
          }
        );
        if (typeof data.serverTime === "number") {
          setPresenceServerTime(data.serverTime);
        } else {
          setPresenceServerTime(Date.now());
        }
      } catch (err) {
        if (!silent) {
          setPresenceError(
            err instanceof Error ? err.message : "Gagal memuat status online pengguna."
          );
        }
      } finally {
        if (!silent) setLoadingPresence(false);
      }
    },
    [isSuper, getAuthToken]
  );

  useEffect(() => {
    void loadSchoolsData();
    void loadEmails();
    void loadLocals();
    if (isSuper) {
      void loadPresence(false);
    }
  }, [loadSchoolsData, loadEmails, loadLocals, isSuper, loadPresence]);

  useEffect(() => {
    if (!isSuper) return;
    if (activeTab === "presence") {
      void loadPresence(true);
    }
    const intervalMs = activeTab === "presence" ? 15_000 : 30_000;
    const timer = window.setInterval(() => {
      void loadPresence(true);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isSuper, activeTab, loadPresence]);

  const allPresenceUsers = useMemo<PresenceUserItem[]>(() => {
    const map = new Map<string, PresenceUserItem>();
    for (const u of presenceUsers) {
      const key = u.accountKey;
      const schoolName =
        u.schoolName || (u.schoolId ? schoolNameById.get(u.schoolId) || u.schoolId : "");
      map.set(key, {
        ...u,
        schoolName,
      });
    }

    if (isSuper) {
      for (const emailRec of emailUsers) {
        if (!emailRec.active) continue;
        const cleanEmail = normalizeEmail(emailRec.email);
        if (!cleanEmail) continue;
        const key = `google:${cleanEmail}`;
        if (map.has(key)) continue;
        const cleanSchoolId = (emailRec.schoolId || "").trim().toLowerCase();
        map.set(key, {
          accountKey: key,
          name: emailRec.nama || cleanEmail,
          role: emailRec.role,
          schoolId: cleanSchoolId,
          schoolName:
            emailRec.schoolName ||
            (cleanSchoolId ? schoolNameById.get(cleanSchoolId) || cleanSchoolId : ""),
          provider: "google",
          email: cleanEmail,
          username: "",
          status: "offline",
          isOnline: false,
          lastSeenMs: 0,
          lastSeenAt: "",
          lastEventAt: "",
          idleMs: null,
        });
      }

      for (const localRec of localUsers) {
        if (!localRec.active) continue;
        const cleanUsername = (localRec.username || "").trim().toLowerCase();
        if (!cleanUsername) continue;
        const key = `local:${cleanUsername}`;
        if (map.has(key)) continue;
        const cleanSchoolId = (localRec.schoolId || "").trim().toLowerCase();
        map.set(key, {
          accountKey: key,
          name: localRec.nama || cleanUsername,
          role: localRec.role,
          schoolId: cleanSchoolId,
          schoolName:
            localRec.schoolName ||
            (cleanSchoolId ? schoolNameById.get(cleanSchoolId) || cleanSchoolId : ""),
          provider: "local",
          email: "",
          username: cleanUsername,
          status: "offline",
          isOnline: false,
          lastSeenMs: 0,
          lastSeenAt: "",
          lastEventAt: "",
          idleMs: null,
        });
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      if (a.lastSeenMs !== b.lastSeenMs) return b.lastSeenMs - a.lastSeenMs;
      return (a.name || a.email || a.username).localeCompare(b.name || b.email || b.username);
    });
    return list;
  }, [presenceUsers, emailUsers, localUsers, isSuper, schoolNameById]);

  const effectivePresenceSummary = useMemo<PresenceSummary>(() => {
    const onlineCount = allPresenceUsers.reduce((acc, u) => acc + (u.isOnline ? 1 : 0), 0);
    const totalCount = allPresenceUsers.length;
    return {
      onlineCount,
      offlineCount: Math.max(0, totalCount - onlineCount),
      totalCount,
    };
  }, [allPresenceUsers]);

  const filteredPresenceUsers = useMemo(() => {
    const q = presenceSearch.trim().toLowerCase();
    return allPresenceUsers.filter((u) => {
      if (presenceFilter === "online" && !u.isOnline) return false;
      if (presenceFilter === "offline" && u.isOnline) return false;
      if (!q) return true;
      return (
        (u.schoolName || "").toLowerCase().includes(q) ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.username || "").toLowerCase().includes(q) ||
        roleLabel(u.role).toLowerCase().includes(q)
      );
    });
  }, [allPresenceUsers, presenceFilter, presenceSearch]);

  // --- School handlers (SuperAdmin only) ---
  const resetSchoolForm = () => {
    setSchoolIdInput("");
    setSchoolNameInput("");
    setEditingSchoolId(null);
  };

  const handleSubmitSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuper) return;
    setSavingSchool(true);
    try {
      const cleanId = normalizeSchoolId(editingSchoolId || schoolIdInput);
      if (authProvider === "google") {
        const { message } = await upsertSchoolFirestore({
          schoolId: cleanId,
          schoolName: schoolNameInput.trim(),
        });
        onNotify(message, "success");
        resetSchoolForm();
        await loadSchoolsData();
        return;
      }
      const token = await getAuthToken();
      if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
      const { message } = await upsertSchool(token, {
        schoolId: cleanId,
        schoolName: schoolNameInput.trim(),
      });
      onNotify(message, "success");
      resetSchoolForm();
      await loadSchoolsData();
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal menyimpan sekolah.";
      onNotify(
        raw.startsWith("{")
          ? "Gagal menyimpan sekolah ke Firestore. Pastikan rules Firestore terbaru sudah di-publish."
          : raw,
        "error"
      );
    } finally {
      setSavingSchool(false);
    }
  };

  const handleConfirmDeleteSchool = async (schoolId: string) => {
    if (!isSuper) return;
    setDeletingSchool(schoolId);
    try {
      const msg =
        authProvider === "google"
          ? await deleteSchoolFirestore(schoolId)
          : await (async () => {
              const token = await getAuthToken();
              if (!token) throw new Error("Sesi login berakhir.");
              return deleteSchool(token, schoolId);
            })();
      setSchools((prev) => prev.filter((s) => s.schoolId !== schoolId));
      setConfirmDeleteSchool(null);
      if (editingSchoolId === schoolId) resetSchoolForm();
      onNotify(msg, "info");
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal menghapus sekolah.";
      onNotify(raw.startsWith("{") ? "Gagal menghapus sekolah dari Firestore." : raw, "error");
    } finally {
      setDeletingSchool(null);
    }
  };

  // --- Email handlers ---
  const resetEmailForm = () => {
    setEmailInput("");
    setEmailNamaInput("");
    setEmailRoleInput("guru");
    setEmailSchoolIdInput(isSuper ? "" : ownSchoolId);
    setEmailActiveInput(true);
    setEditingEmail(null);
  };

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    try {
      const cleanEmail = normalizeEmail(emailInput);
      const chosenRole: UserRole = isSuper
        ? emailRoleInput
        : emailRoleInput === "kepsek"
          ? "kepsek"
          : "guru";
      const chosenSchoolId = isSuper ? normalizeSchoolId(emailSchoolIdInput) : ownSchoolId;
      if (!isSuper && !chosenSchoolId) {
        throw new Error("Akun Admin Sekolah Anda belum terhubung ke ID sekolah.");
      }
      const chosenSchoolName = chosenSchoolId
        ? schoolNameById.get(chosenSchoolId) || (isSuper ? chosenSchoolId : currentSchoolName || chosenSchoolId)
        : "";

      if (editingEmail) {
        await updateAllowedUser({
          email: editingEmail,
          nama: emailNamaInput,
          role: chosenRole,
          schoolId: chosenSchoolId,
          schoolName: chosenSchoolName,
          active: emailActiveInput,
        });
        onNotify(`Data "${editingEmail}" berhasil diperbarui.`, "success");
      } else {
        await createAllowedUser({
          email: cleanEmail,
          nama: emailNamaInput,
          role: chosenRole,
          schoolId: chosenSchoolId,
          schoolName: chosenSchoolName,
          active: emailActiveInput,
          allowUpsert: isSuper,
        });
        onNotify(`Email "${cleanEmail}" berhasil didaftarkan.`, "success");
      }
      resetEmailForm();
      await loadEmails();
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal menyimpan data akun.";
      const friendly = raw.startsWith("{")
        ? isSuper
          ? "Gagal menyimpan data. Pastikan format email dan ID sekolah benar."
          : "Gagal menyimpan data. Admin Sekolah hanya dapat mengelola akun Guru atau Kepala Sekolah di sekolah sendiri."
        : raw;
      onNotify(friendly, "error");
    } finally {
      setSavingEmail(false);
    }
  };

  const handleToggleEmailActive = async (record: AllowedUserRecord) => {
    if (isBootstrapSuperAdminEmail(record.email)) return;
    setTogglingEmail(record.email);
    try {
      await updateAllowedUser({
        email: record.email,
        nama: record.nama,
        role: isSuper ? record.role : record.role === "kepsek" ? "kepsek" : "guru",
        schoolId: isSuper ? record.schoolId : ownSchoolId,
        schoolName: isSuper ? record.schoolName : currentSchoolName || record.schoolName,
        active: !record.active,
      });
      setEmailUsers((prev) =>
        prev.map((u) => (u.email === record.email ? { ...u, active: !u.active } : u))
      );
      onNotify(
        !record.active
          ? `Akses "${record.email}" diaktifkan kembali.`
          : `Akses "${record.email}" dinonaktifkan.`,
        "info"
      );
    } catch {
      onNotify("Gagal mengubah status akun email.", "error");
    } finally {
      setTogglingEmail(null);
    }
  };

  const handleConfirmDeleteEmail = async (email: string) => {
    setDeletingEmail(email);
    try {
      await deleteAllowedUser(email);
      setEmailUsers((prev) => prev.filter((u) => u.email !== email));
      setConfirmDeleteEmail(null);
      if (editingEmail === email) resetEmailForm();
      onNotify(`Email "${email}" dihapus dari daftar izin akses.`, "info");
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal menghapus akun.";
      onNotify(raw.startsWith("{") ? "Gagal menghapus akun dari database." : raw, "error");
    } finally {
      setDeletingEmail(null);
    }
  };

  // --- Local Username/Password handlers ---
  const resetLocalForm = () => {
    setUUsername("");
    setUNama("");
    setUPassword("");
    setURole("guru");
    setUSchoolId(isSuper ? "" : ownSchoolId);
    setUActive(true);
    setEditingUsername(null);
  };

  const handleSubmitLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLocal(true);
    try {
      const chosenRole: UserRole = isSuper
        ? uRole
        : uRole === "kepsek"
          ? "kepsek"
          : "guru";
      const chosenSchoolId = isSuper ? normalizeSchoolId(uSchoolId) : ownSchoolId;
      if (!isSuper && !chosenSchoolId) {
        throw new Error("Akun Admin Sekolah Anda belum terhubung ke ID sekolah.");
      }
      const chosenSchoolName = chosenSchoolId
        ? schoolNameById.get(chosenSchoolId) || (isSuper ? chosenSchoolId : currentSchoolName || chosenSchoolId)
        : "";

      if (authProvider === "google") {
        const msg = editingUsername
          ? await updateStaffAccountFirestore({
              username: editingUsername,
              nama: uNama.trim(),
              role: chosenRole,
              schoolId: chosenSchoolId,
              schoolName: chosenSchoolName,
              active: uActive,
            })
          : await createStaffAccountFirestore({
              username: uUsername.trim(),
              nama: uNama.trim(),
              password: uPassword,
              role: chosenRole,
              schoolId: chosenSchoolId,
              schoolName: chosenSchoolName,
              active: uActive,
            });
        onNotify(msg, "success");
        resetLocalForm();
        await loadLocals();
        return;
      }

      const token = await getAuthToken();
      if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
      const msg = await upsertLocalUser(token, {
        username: editingUsername || uUsername.trim(),
        nama: uNama.trim(),
        password: uPassword,
        role: chosenRole,
        schoolId: chosenSchoolId,
        schoolName: chosenSchoolName,
        active: uActive,
      });
      onNotify(msg, "success");
      resetLocalForm();
      await loadLocals();
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal menyimpan akun username.";
      onNotify(
        raw.startsWith("{")
          ? isSuper
            ? "Gagal menyimpan akun ke Firestore. Pastikan rules Firestore terbaru sudah di-publish."
            : "Gagal menyimpan akun. Admin Sekolah hanya dapat mengelola akun Guru atau Kepala Sekolah di sekolah sendiri."
          : raw,
        "error"
      );
    } finally {
      setSavingLocal(false);
    }
  };

  const handleToggleLocalActive = async (record: LocalUserRecord) => {
    setTogglingUsername(record.username);
    try {
      if (authProvider === "google") {
        await updateStaffAccountFirestore({
          username: record.username,
          nama: record.nama,
          role: isSuper ? record.role : record.role === "kepsek" ? "kepsek" : "guru",
          schoolId: isSuper ? record.schoolId : ownSchoolId,
          schoolName: isSuper ? record.schoolName : currentSchoolName || record.schoolName,
          active: !record.active,
        });
      } else {
        const token = await getAuthToken();
        if (!token) throw new Error("Sesi login berakhir.");
        await upsertLocalUser(token, {
          username: record.username,
          nama: record.nama,
          password: "",
          role: isSuper ? record.role : record.role === "kepsek" ? "kepsek" : "guru",
          schoolId: isSuper ? record.schoolId : ownSchoolId,
          schoolName: isSuper ? record.schoolName : currentSchoolName || record.schoolName,
          active: !record.active,
        });
      }
      setLocalUsers((prev) =>
        prev.map((u) => (u.username === record.username ? { ...u, active: !u.active } : u))
      );
      onNotify(
        !record.active
          ? `Akun "${record.username}" diaktifkan kembali.`
          : `Akun "${record.username}" dinonaktifkan.`,
        "info"
      );
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal mengubah status akun.";
      onNotify(raw.startsWith("{") ? "Gagal mengubah status akun di Firestore." : raw, "error");
    } finally {
      setTogglingUsername(null);
    }
  };

  const handleConfirmDeleteLocal = async (username: string) => {
    setDeletingUsername(username);
    try {
      const msg =
        authProvider === "google"
          ? await deleteStaffAccountFirestore(username)
          : await (async () => {
              const token = await getAuthToken();
              if (!token) throw new Error("Sesi login berakhir.");
              return deleteLocalUser(token, username);
            })();
      setLocalUsers((prev) => prev.filter((u) => u.username !== username));
      setConfirmDeleteUsername(null);
      if (editingUsername === username) resetLocalForm();
      onNotify(msg, "info");
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal menghapus akun.";
      onNotify(raw.startsWith("{") ? "Gagal menghapus akun dari Firestore." : raw, "error");
    } finally {
      setDeletingUsername(null);
    }
  };

  const filteredEmails = useMemo(() => {
    const q = emailSearch.trim().toLowerCase();
    if (!q) return emailUsers;
    return emailUsers.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.nama.toLowerCase().includes(q) ||
        (u.schoolName || u.schoolId || "").toLowerCase().includes(q)
    );
  }, [emailUsers, emailSearch]);

  const filteredLocals = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    if (!q) return localUsers;
    return localUsers.filter(
      (u) =>
        u.username.toLowerCase().includes(q) ||
        u.nama.toLowerCase().includes(q) ||
        (u.schoolName || u.schoolId || "").toLowerCase().includes(q)
    );
  }, [localUsers, localSearch]);

  const stats = useMemo(() => {
    const missingBootstrap = isSuper
      ? BOOTSTRAP_SUPER_ADMIN_EMAILS.filter(
          (adminEmail) => !emailUsers.some((u) => normalizeEmail(u.email) === adminEmail)
        ).length
      : 0;
    const totalEmails = emailUsers.length + missingBootstrap;
    const totalLocals = localUsers.length;
    const active =
      emailUsers.filter((u) => u.active).length +
      missingBootstrap +
      localUsers.filter((u) => u.active).length;
    const inactive =
      emailUsers.filter((u) => !u.active).length + localUsers.filter((u) => !u.active).length;
    return { totalEmails, totalLocals, active, inactive };
  }, [emailUsers, localUsers, isSuper]);

  const isPrimaryOwner = (email: string) => isBootstrapSuperAdminEmail(email);

  const canManageEmailRecord = (record: AllowedUserRecord) => {
    if (isSuper) return !isPrimaryOwner(record.email);
    return (
      (record.role === "guru" || record.role === "kepsek") &&
      (record.schoolId || "").toLowerCase() === ownSchoolId
    );
  };

  const canManageLocalRecord = (record: LocalUserRecord) => {
    if (isSuper) return true;
    return (
      (record.role === "guru" || record.role === "kepsek") &&
      (record.schoolId || "").toLowerCase() === ownSchoolId
    );
  };

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-brand">
            {isSuper ? "Kontrol Akses Multi-Sekolah" : "Manajemen Guru Sekolah"}
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-1.5">
            {isSuper ? (
              <>
                Panel <span className="text-lime-brand">SuperAdmin</span>
              </>
            ) : (
              <>
                Panel <span className="text-lime-brand">Admin Sekolah</span>
              </>
            )}
          </h1>
          {!isSuper && (
            <p className="text-sm text-muted mt-1">
              Sekolah:{" "}
              <strong className="text-white">
                {currentSchoolName || schoolNameById.get(ownSchoolId) || ownSchoolId}
              </strong>{" "}
              <span className="font-mono text-xs text-sky-brand">({ownSchoolId})</span>
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            void loadSchoolsData();
            void loadEmails();
            void loadLocals();
          }}
          disabled={loadingSchools || loadingEmails || loadingLocals}
          className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-2 transition"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${
              loadingSchools || loadingEmails || loadingLocals ? "animate-spin" : ""
            }`}
          />
          Muat Ulang
        </button>
      </div>

      {/* School AI key read-only status banner for Admin Sekolah (no API key input UI) */}
      {!isSuper && (
        <div className="bg-panel border border-line rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-sky-brand shrink-0" />
              <span>Status Kunci AI Sekolah</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              {ownSchoolRecord?.hasCustomGeminiKey
                ? "Seluruh akun Admin Sekolah, Kepala Sekolah, dan Guru di sekolah ini otomatis memakai kunci AI khusus yang tersimpan aman di server."
                : "Saat ini sekolah Anda memakai kunci AI default server. Untuk memakai kuota/kunci AI sekolah sendiri, SuperAdmin atau pengelola hosting cukup menambahkannya di konfigurasi server (SCHOOL_GEMINI_KEYS_JSON / SCHOOL_GROQ_KEYS_JSON)."}
            </p>
          </div>
          <span
            className={`text-xs font-bold whitespace-nowrap ${
              ownSchoolRecord?.hasCustomGeminiKey ? "text-lime-brand" : "text-amber-brand"
            }`}
          >
            {ownSchoolRecord?.hasCustomGeminiKey ? "Kunci Khusus Aktif" : "Default Server"}
          </span>
        </div>
      )}

      {/* Compact Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted font-medium">
            {isSuper ? "Sekolah Terdaftar" : "Email Google"}
          </div>
          <div className="font-display font-extrabold text-2xl text-white mt-1 tabular-nums">
            {isSuper ? schools.length : stats.totalEmails}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted font-medium">
            {isSuper ? "Email Google" : "Akun Username"}
          </div>
          <div className="font-display font-extrabold text-2xl text-sky-brand mt-1 tabular-nums">
            {isSuper ? stats.totalEmails : stats.totalLocals}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted font-medium">Total Aktif</div>
          <div className="font-display font-extrabold text-2xl text-lime-brand mt-1 tabular-nums">
            {stats.active}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted font-medium">Dinonaktifkan</div>
          <div className="font-display font-extrabold text-2xl text-danger mt-1 tabular-nums">
            {stats.inactive}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap p-1 rounded-2xl bg-panel border border-line gap-1">
        {isSuper && (
          <button
            type="button"
            onClick={() => setActiveTab("schools")}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === "schools"
                ? "bg-lime-brand text-obsidian"
                : "text-muted hover:text-ink"
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            Sekolah &amp; Kunci AI
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab("email")}
          className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === "email"
              ? "bg-lime-brand text-obsidian"
              : "text-muted hover:text-ink"
          }`}
        >
          <Mail className="w-4 h-4 shrink-0" />
          Email Google
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("username")}
          className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === "username"
              ? "bg-lime-brand text-obsidian"
              : "text-muted hover:text-ink"
          }`}
        >
          <KeyRound className="w-4 h-4 shrink-0" />
          Username &amp; Password
        </button>
        {isSuper && (
          <button
            type="button"
            onClick={() => setActiveTab("presence")}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === "presence"
                ? "bg-lime-brand text-obsidian"
                : "text-muted hover:text-ink"
            }`}
          >
            <Wifi className="w-4 h-4 shrink-0" />
            Status Online
            <span
              className={`ml-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold leading-none ${
                activeTab === "presence"
                  ? "bg-obsidian/15 text-obsidian"
                  : effectivePresenceSummary.onlineCount > 0
                    ? "bg-[#22ff66]/15 text-[#6bff8f]"
                    : "bg-panel-alt text-muted"
              }`}
            >
              {effectivePresenceSummary.onlineCount}
            </span>
          </button>
        )}
        {isSuper && (
          <button
            type="button"
            onClick={() => setActiveTab("logo")}
            className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition whitespace-nowrap ${
              activeTab === "logo"
                ? "bg-lime-brand text-obsidian"
                : "text-muted hover:text-ink"
            }`}
          >
            <ImageIcon className="w-4 h-4 shrink-0" />
            Logo &amp; Video Loading
          </button>
        )}
      </div>

      {/* TAB 0: SCHOOLS REGISTRY (SuperAdmin only) */}
      {isSuper && activeTab === "schools" && (
        <>
          <form
            onSubmit={handleSubmitSchool}
            className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <Building2 className="w-5 h-5 text-lime-brand shrink-0" />
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  {editingSchoolId ? `Edit Sekolah "${editingSchoolId}"` : "Tambah Sekolah Baru"}
                </h2>
              </div>
              <p className="text-sm text-muted">
                Daftarkan sekolah agar akun <strong className="text-ink">Admin Sekolah</strong>,{" "}
                <strong className="text-ink">Kepala Sekolah</strong>, dan{" "}
                <strong className="text-ink">Guru</strong> dapat dikelompokkan per sekolah. Untuk
                memasang kunci AI khusus tiap sekolah secara aman, simpan di variabel environment /
                Cloudflare Secrets <span className="font-mono text-sky-brand">SCHOOL_GEMINI_KEYS_JSON</span>{" "}
                dengan format <span className="font-mono text-ink">{`{"id-sekolah":"API_KEY"}`}</span>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sch_id" className={labelCls}>
                  ID Sekolah (unik, huruf kecil tanpa spasi)
                </label>
                <input
                  id="sch_id"
                  type="text"
                  required
                  disabled={Boolean(editingSchoolId)}
                  maxLength={MAX_SCHOOL_ID_LENGTH}
                  value={schoolIdInput}
                  onChange={(e) => setSchoolIdInput(e.target.value)}
                  placeholder="sdn-01-sukamaju"
                  className={`${inputCls} font-mono disabled:opacity-60`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sch_name" className={labelCls}>
                  Nama Resmi Sekolah
                </label>
                <input
                  id="sch_name"
                  type="text"
                  required
                  maxLength={MAX_SCHOOL_NAME_LENGTH}
                  value={schoolNameInput}
                  onChange={(e) => setSchoolNameInput(e.target.value)}
                  placeholder="SDN 01 Sukamaju"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={savingSchool}
                className="h-10 px-5 rounded-xl bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-50 transition whitespace-nowrap"
              >
                {savingSchool ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Building2 className="w-3.5 h-3.5" />
                )}
                {editingSchoolId ? "Simpan Perubahan" : "Simpan Sekolah"}
              </button>
              {editingSchoolId && (
                <button
                  type="button"
                  onClick={resetSchoolForm}
                  className="h-10 px-4 rounded-xl bg-panel-alt border border-line text-xs font-semibold text-muted hover:text-ink transition whitespace-nowrap"
                >
                  Batal Edit
                </button>
              )}
            </div>
          </form>

          <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-sky-brand shrink-0" />
              Daftar Sekolah &amp; Status Kunci AI Server
            </h2>

            {schoolLoadError && (
              <div role="alert" className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/35 text-xs text-[#ffb4b4]">
                {schoolLoadError}
              </div>
            )}
            {schoolKeyStatusWarning && (
              <div role="alert" className="px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200 leading-relaxed">
                {schoolKeyStatusWarning}
              </div>
            )}

            <div className="overflow-x-auto border-t border-line pt-2">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-semibold text-muted">
                    <th className="py-3 pr-4">Nama Sekolah</th>
                    <th className="py-3 pr-4">ID Sekolah</th>
                    <th className="py-3 pr-4">Kunci Gemini Server</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {loadingSchools ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-xs text-muted">
                        Memuat daftar sekolah...
                      </td>
                    </tr>
                  ) : schools.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-sm text-muted">
                        Belum ada sekolah terdaftar. Tambahkan sekolah pertama menggunakan formulir di atas.
                      </td>
                    </tr>
                  ) : (
                    schools.map((sch) => (
                      <tr key={sch.schoolId} className="hover:bg-panel-alt/40 transition-colors">
                        <td className="py-3 pr-4 font-semibold text-white">{sch.schoolName}</td>
                        <td className="py-3 pr-4 text-xs font-mono text-sky-brand">{sch.schoolId}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`text-xs font-semibold ${
                              sch.hasCustomGeminiKey
                                ? "text-lime-brand"
                                : schoolKeyCheckDone
                                  ? "text-muted"
                                  : "text-amber-brand"
                            }`}
                          >
                            {sch.hasCustomGeminiKey
                              ? "Kunci Khusus Aktif"
                              : schoolKeyCheckDone
                                ? "Default Server"
                                : "Belum Tercek"}
                          </span>
                          {sch.hasCustomGroqKey && (
                            <div className="text-[11px] text-sky-brand font-medium mt-0.5">
                              Groq Khusus Aktif
                            </div>
                          )}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSchoolId(sch.schoolId);
                                setSchoolIdInput(sch.schoolId);
                                setSchoolNameInput(sch.schoolName);
                              }}
                              aria-label={`Edit ${sch.schoolName}`}
                              className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-lime-brand hover:text-lime-brand text-muted grid place-items-center transition"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteSchool === sch.schoolId ? (
                              <div className="inline-flex items-center gap-1.5 bg-danger/10 border border-danger/35 rounded-lg px-2 py-1">
                                <span className="text-xs text-[#ffb4b4] font-medium">Hapus?</span>
                                <button
                                  type="button"
                                  disabled={deletingSchool === sch.schoolId}
                                  onClick={() => void handleConfirmDeleteSchool(sch.schoolId)}
                                  className="h-7 px-2.5 rounded bg-danger text-white text-xs font-bold inline-flex items-center gap-1"
                                >
                                  Ya
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSchool(null)}
                                  className="h-7 px-2 rounded bg-panel-alt border border-line text-xs text-muted hover:text-ink"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSchool(sch.schoolId)}
                                aria-label={`Hapus ${sch.schoolName}`}
                                className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-danger hover:text-danger text-muted grid place-items-center transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* TAB 1: GOOGLE EMAIL ALLOWLIST */}
      {activeTab === "email" && (
        <>
          {authProvider !== "google" ? (
            <div className="bg-panel border border-amber-brand/40 rounded-2xl p-6 text-sm text-muted leading-relaxed">
              Untuk menambah atau mengelola daftar <strong className="text-white">Email Google</strong>,
              silakan masuk menggunakan akun <strong className="text-white">Google</strong> Anda.
              Saat login dengan Username &amp; Password, Anda tetap dapat mengelola penuh tab{" "}
              <strong className="text-lime-brand">Username &amp; Password</strong>.
            </div>
          ) : (
            <>
              {isSuper && (
                <div className="bg-sky-brand/10 border border-sky-brand/35 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-sky-brand shrink-0" />
                      <span>Pintasan Izin Google Cloud (Test Users)</span>
                    </div>
                    <p className="text-xs text-ink/90 leading-relaxed max-w-2xl">
                      Jika proyek Google masih mode <strong className="text-white">Testing</strong>,
                      daftarkan juga email guru/admin di halaman{" "}
                      <strong className="text-white">Test users</strong> Google Cloud agar tidak
                      terkena <span className="font-mono">Error 403</span>.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const list = Array.from(
                          new Set([
                            ...BOOTSTRAP_SUPER_ADMIN_EMAILS,
                            ...emailUsers.filter((u) => u.active).map((u) => normalizeEmail(u.email)),
                          ])
                        ).join(", ");
                        void copyTextSafe(list).then((ok) =>
                          onNotify(
                            ok
                              ? "Daftar email aktif disalin. Tempel di kolom Test users Google Cloud."
                              : "Gagal menyalin daftar email.",
                            ok ? "success" : "error"
                          )
                        );
                      }}
                      className="h-9 px-3.5 rounded-xl bg-panel border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Salin Semua Email
                    </button>
                    {safeHttpsUrl(GOOGLE_AUTH_AUDIENCE_URL) && (
                      <a
                        href={safeHttpsUrl(GOOGLE_AUTH_AUDIENCE_URL)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-4 rounded-xl bg-sky-brand text-[#061826] font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Buka Test Users Google
                      </a>
                    )}
                  </div>
                </div>
              )}

              <form
                onSubmit={handleSubmitEmail}
                className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <UserPlus className="w-5 h-5 text-lime-brand shrink-0" />
                    <h2 className="font-display font-bold text-base sm:text-lg text-white">
                      {editingEmail
                        ? "Edit Akses Email Google"
                        : isSuper
                          ? "Daftarkan Email Google (Admin Sekolah / Kepala Sekolah / Guru)"
                          : "Daftarkan Email Google Guru / Kepala Sekolah"}
                    </h2>
                  </div>
                  <p className="text-sm text-muted">
                    Setiap akun tetap menyimpan dokumen ke <strong className="text-ink">Google Drive pribadi masing-masing</strong>.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="sa_email" className={labelCls}>
                        Email Google
                      </label>
                      <input
                        id="sa_email"
                        type="email"
                        required
                        disabled={Boolean(editingEmail)}
                        maxLength={MAX_EMAIL_LENGTH}
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="nama.guru@gmail.com"
                        className={`${inputCls} disabled:opacity-60`}
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="sa_nama" className={labelCls}>
                        Nama Lengkap &amp; Gelar
                      </label>
                      <input
                        id="sa_nama"
                        type="text"
                        required
                        maxLength={MAX_NAMA_LENGTH}
                        value={emailNamaInput}
                        onChange={(e) => setEmailNamaInput(e.target.value)}
                        placeholder="Budi Santoso, S.Pd."
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className={`grid grid-cols-1 gap-4 ${isSuper ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                    {isSuper && (
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="sa_school" className={labelCls}>
                          Sekolah
                        </label>
                        <select
                          id="sa_school"
                          value={emailSchoolIdInput}
                          onChange={(e) => setEmailSchoolIdInput(e.target.value)}
                          className={inputCls}
                        >
                          <option value="">Umum / Default</option>
                          {schools.map((sch) => (
                            <option key={sch.schoolId} value={sch.schoolId}>
                              {sch.schoolName}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="sa_role" className={labelCls}>
                        Peran
                      </label>
                      <select
                        id="sa_role"
                        disabled={editingEmail ? isPrimaryOwner(editingEmail) : false}
                        value={emailRoleInput}
                        onChange={(e) => setEmailRoleInput(e.target.value as UserRole)}
                        className={`${inputCls} disabled:opacity-60`}
                      >
                        <option value="guru">Guru</option>
                        <option value="kepsek">Kepala Sekolah</option>
                        {isSuper && <option value="admin_sekolah">Admin Sekolah</option>}
                        {isSuper && <option value="superadmin">SuperAdmin</option>}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="sa_active" className={labelCls}>
                        Status
                      </label>
                      <select
                        id="sa_active"
                        disabled={editingEmail ? isPrimaryOwner(editingEmail) : false}
                        value={emailActiveInput ? "aktif" : "nonaktif"}
                        onChange={(e) => setEmailActiveInput(e.target.value === "aktif")}
                        className={`${inputCls} disabled:opacity-60`}
                      >
                        <option value="aktif">Aktif</option>
                        <option value="nonaktif">Nonaktif</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={savingEmail}
                    className="h-10 px-5 rounded-xl bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-50 transition whitespace-nowrap"
                  >
                    {savingEmail ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5" />
                    )}
                    {editingEmail ? "Simpan Perubahan" : "Tambahkan Email"}
                  </button>

                  {editingEmail && (
                    <button
                      type="button"
                      onClick={resetEmailForm}
                      className="h-10 px-4 rounded-xl bg-panel-alt border border-line text-xs font-semibold text-muted hover:text-ink transition whitespace-nowrap"
                    >
                      Batal Edit
                    </button>
                  )}
                </div>
              </form>

              <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-sky-brand shrink-0" />
                    <h2 className="font-display font-bold text-base sm:text-lg text-white">
                      {isSuper ? "Daftar Email Google" : "Daftar Email Google Sekolah Ini"}
                    </h2>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={emailSearch}
                      onChange={(e) => setEmailSearch(e.target.value)}
                      placeholder="Cari nama, email, sekolah..."
                      className="w-full h-9 pl-9 pr-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand transition"
                    />
                  </div>
                </div>

                {isSuper && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-amber-brand/10 border border-amber-brand/30 text-xs text-[#ffd2b0] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong className="text-white">SuperAdmin Utama (SDN SUKOMORO 1):</strong>{" "}
                      <span className="font-mono">{BOOTSTRAP_SUPER_ADMIN_EMAILS.join(" · ")}</span>{" "}
                      (selalu aktif &amp; terlindungi)
                    </span>
                    {isBootstrapSuperAdminEmail(currentEmail) && (
                      <span className="text-lime-brand font-semibold">Sedang digunakan</span>
                    )}
                  </div>
                )}

                {emailLoadError && (
                  <div
                    role="alert"
                    className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/35 text-xs text-[#ffb4b4]"
                  >
                    {emailLoadError}
                  </div>
                )}

                <div className="overflow-x-auto border-t border-line pt-2">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-line text-left text-xs font-semibold text-muted">
                        <th className="py-3 pr-4">Nama</th>
                        <th className="py-3 pr-4">Email Google</th>
                        <th className="py-3 pr-4">Sekolah</th>
                        <th className="py-3 pr-4">Peran</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {loadingEmails ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-xs text-muted">
                            Memuat daftar email Google...
                          </td>
                        </tr>
                      ) : filteredEmails.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-sm text-muted">
                            {emailSearch.trim()
                              ? "Tidak ada email yang cocok dengan pencarian."
                              : "Belum ada email guru terdaftar."}
                          </td>
                        </tr>
                      ) : (
                        filteredEmails.map((record) => {
                          const canEdit = canManageEmailRecord(record);
                          const isConfirming = confirmDeleteEmail === record.email;
                          const isDeleting = deletingEmail === record.email;
                          const isToggling = togglingEmail === record.email;
                          return (
                            <tr
                              key={record.email}
                              className="hover:bg-panel-alt/40 transition-colors"
                            >
                              <td className="py-3 pr-4 font-semibold text-white">{record.nama}</td>
                              <td className="py-3 pr-4 text-xs font-mono text-ink">
                                <div className="inline-flex items-center gap-1.5">
                                  <span>{record.email}</span>
                                  <button
                                    type="button"
                                    aria-label={`Salin ${record.email}`}
                                    onClick={() => {
                                      void copyTextSafe(record.email).then((ok) =>
                                        onNotify(
                                          ok ? `Email "${record.email}" disalin.` : "Gagal menyalin.",
                                          ok ? "info" : "error"
                                        )
                                      );
                                    }}
                                    className="p-1 rounded text-muted hover:text-lime-brand transition"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                              <td className="py-3 pr-4 text-xs text-muted">
                                {record.schoolName ||
                                  (record.schoolId ? schoolNameById.get(record.schoolId) || record.schoolId : "Umum")}
                              </td>
                              <td className="py-3 pr-4">
                                <span className={`text-xs font-semibold ${roleColor(record.role)}`}>
                                  {roleLabel(record.role)}
                                </span>
                              </td>
                              <td className="py-3 pr-4">
                                <span
                                  className={`text-xs font-semibold ${
                                    record.active ? "text-lime-brand" : "text-danger"
                                  }`}
                                >
                                  {record.active ? "Aktif" : "Nonaktif"}
                                </span>
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {canEdit && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingEmail(record.email);
                                          setEmailInput(record.email);
                                          setEmailNamaInput(record.nama);
                                          setEmailRoleInput(record.role);
                                          setEmailSchoolIdInput(record.schoolId || ownSchoolId);
                                          setEmailActiveInput(record.active);
                                        }}
                                        aria-label={`Edit ${record.email}`}
                                        className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-lime-brand hover:text-lime-brand text-muted grid place-items-center transition"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>

                                      <button
                                        type="button"
                                        disabled={isToggling}
                                        onClick={() => void handleToggleEmailActive(record)}
                                        title={record.active ? "Nonaktifkan" : "Aktifkan"}
                                        className={`h-8 w-8 rounded-lg bg-panel-alt border border-line grid place-items-center transition disabled:opacity-50 ${
                                          record.active
                                            ? "text-muted hover:border-amber-brand hover:text-amber-brand"
                                            : "text-lime-brand hover:border-lime-brand"
                                        }`}
                                      >
                                        {isToggling ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : record.active ? (
                                          <UserX className="w-3.5 h-3.5" />
                                        ) : (
                                          <UserCheck className="w-3.5 h-3.5" />
                                        )}
                                      </button>

                                      {isConfirming ? (
                                        <div className="inline-flex items-center gap-1.5 bg-danger/10 border border-danger/35 rounded-lg px-2 py-1">
                                          <span className="text-xs text-[#ffb4b4] font-medium">Hapus?</span>
                                          <button
                                            type="button"
                                            disabled={isDeleting}
                                            onClick={() => void handleConfirmDeleteEmail(record.email)}
                                            className="h-7 px-2.5 rounded bg-danger text-white text-xs font-bold inline-flex items-center gap-1"
                                          >
                                            Ya
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteEmail(null)}
                                            className="h-7 px-2 rounded bg-panel-alt border border-line text-xs text-muted hover:text-ink"
                                          >
                                            Batal
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteEmail(record.email)}
                                          aria-label={`Hapus ${record.email}`}
                                          className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-danger hover:text-danger text-muted grid place-items-center transition"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}

      {/* TAB 2: USERNAME & PASSWORD ACCOUNTS */}
      {activeTab === "username" && (
        <>
          <form
            onSubmit={handleSubmitLocal}
            className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div>
              <div className="flex items-center gap-2.5 mb-1">
                <KeyRound className="w-5 h-5 text-lime-brand shrink-0" />
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  {editingUsername
                    ? `Edit Akun "${editingUsername}"`
                    : isSuper
                      ? "Buat Akun Username (Admin Sekolah / Kepala Sekolah / Guru)"
                      : "Buat Akun Username Guru / Kepala Sekolah"}
                </h2>
              </div>
              <p className="text-sm text-muted">
                {authProvider === "google"
                  ? "Akun username disimpan permanen di Firebase Authentication & Firestore (berfungsi di versi live maupun domain kustom)."
                  : "Password dienkripsi di server. Setiap akun tetap bisa menghubungkan Google Drive pribadi kapan saja di menu "}
                {authProvider !== "google" && (
                  <strong className="text-ink">Drive &amp; Pengaturan</strong>
                )}
                {authProvider !== "google" && "."}
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="lu_user" className={labelCls}>
                    Username
                  </label>
                  <input
                    id="lu_user"
                    type="text"
                    required
                    disabled={Boolean(editingUsername)}
                    value={uUsername}
                    onChange={(e) => setUUsername(e.target.value)}
                    placeholder="budi_guru"
                    className={`${inputCls} font-mono disabled:opacity-60`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="lu_pass" className={labelCls}>
                    {editingUsername
                      ? authProvider === "google"
                        ? "Password (terkunci)"
                        : "Password Baru"
                      : "Password"}
                  </label>
                  <input
                    id="lu_pass"
                    type="password"
                    required={!editingUsername}
                    disabled={Boolean(editingUsername && authProvider === "google")}
                    value={uPassword}
                    onChange={(e) => setUPassword(e.target.value)}
                    placeholder={
                      editingUsername
                        ? authProvider === "google"
                          ? "Tersimpan di Firebase Auth"
                          : "Opsional"
                        : "Min 6 karakter"
                    }
                    className={`${inputCls} disabled:opacity-60`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="lu_nama" className={labelCls}>
                    Nama Lengkap &amp; Gelar
                  </label>
                  <input
                    id="lu_nama"
                    type="text"
                    required
                    maxLength={120}
                    value={uNama}
                    onChange={(e) => setUNama(e.target.value)}
                    placeholder="Budi Santoso, S.Pd."
                    className={inputCls}
                  />
                </div>
              </div>

              <div className={`grid grid-cols-1 gap-4 ${isSuper ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                {isSuper && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="lu_school" className={labelCls}>
                      Sekolah
                    </label>
                    <select
                      id="lu_school"
                      value={uSchoolId}
                      onChange={(e) => setUSchoolId(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Umum / Default</option>
                      {schools.map((sch) => (
                        <option key={sch.schoolId} value={sch.schoolId}>
                          {sch.schoolName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="lu_role" className={labelCls}>
                    Peran
                  </label>
                  <select
                    id="lu_role"
                    value={uRole}
                    onChange={(e) => setURole(e.target.value as UserRole)}
                    className={inputCls}
                  >
                    <option value="guru">Guru</option>
                    <option value="kepsek">Kepala Sekolah</option>
                    {isSuper && <option value="admin_sekolah">Admin Sekolah</option>}
                    {isSuper && <option value="superadmin">SuperAdmin</option>}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="lu_active" className={labelCls}>
                    Status
                  </label>
                  <select
                    id="lu_active"
                    value={uActive ? "aktif" : "nonaktif"}
                    onChange={(e) => setUActive(e.target.value === "aktif")}
                    className={inputCls}
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={savingLocal}
                className="h-10 px-5 rounded-xl bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-50 transition whitespace-nowrap"
              >
                {savingLocal ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                {editingUsername ? "Simpan Perubahan" : "Buat Akun"}
              </button>

              {editingUsername && (
                <button
                  type="button"
                  onClick={resetLocalForm}
                  className="h-10 px-4 rounded-xl bg-panel-alt border border-line text-xs font-semibold text-muted hover:text-ink transition whitespace-nowrap"
                >
                  Batal Edit
                </button>
              )}
            </div>
          </form>

          <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-sky-brand shrink-0" />
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  {isSuper ? "Daftar Akun Username & Password" : "Daftar Akun Sekolah Ini"}
                </h2>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Cari nama, username, sekolah..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand transition"
                />
              </div>
            </div>

            {localLoadError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/35 text-xs text-[#ffb4b4]"
              >
                {localLoadError}
              </div>
            )}

            <div className="overflow-x-auto border-t border-line pt-2">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-semibold text-muted">
                    <th className="py-3 pr-4">Nama</th>
                    <th className="py-3 pr-4">Username</th>
                    <th className="py-3 pr-4">Sekolah</th>
                    <th className="py-3 pr-4">Peran</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {loadingLocals ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-xs text-muted">
                        Memuat daftar akun username...
                      </td>
                    </tr>
                  ) : filteredLocals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-muted">
                        {localSearch.trim()
                          ? "Tidak ada username yang cocok dengan pencarian."
                          : "Belum ada akun username terdaftar."}
                      </td>
                    </tr>
                  ) : (
                    filteredLocals.map((record) => {
                      const isSelf =
                        authProvider === "local" && currentUsername === record.username;
                      const canEdit = canManageLocalRecord(record);
                      const isConfirming = confirmDeleteUsername === record.username;
                      const isDeleting = deletingUsername === record.username;
                      const isToggling = togglingUsername === record.username;
                      return (
                        <tr
                          key={record.username}
                          className="hover:bg-panel-alt/40 transition-colors"
                        >
                          <td className="py-3 pr-4 font-semibold text-white">{record.nama}</td>
                          <td className="py-3 pr-4 text-xs font-mono text-ink">
                            {record.username}
                          </td>
                          <td className="py-3 pr-4 text-xs text-muted">
                            {record.schoolName ||
                              (record.schoolId ? schoolNameById.get(record.schoolId) || record.schoolId : "Umum")}
                          </td>
                          <td className="py-3 pr-4">
                            <span className={`text-xs font-semibold ${roleColor(record.role)}`}>
                              {roleLabel(record.role)}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`text-xs font-semibold ${
                                record.active ? "text-lime-brand" : "text-danger"
                              }`}
                            >
                              {record.active ? "Aktif" : "Nonaktif"}
                            </span>
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingUsername(record.username);
                                      setUUsername(record.username);
                                      setUNama(record.nama);
                                      setUPassword("");
                                      setURole(record.role);
                                      setUSchoolId(record.schoolId || ownSchoolId);
                                      setUActive(record.active);
                                    }}
                                    aria-label={`Edit ${record.username}`}
                                    className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-lime-brand hover:text-lime-brand text-muted grid place-items-center transition"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>

                                  {!isSelf && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={isToggling}
                                        onClick={() => void handleToggleLocalActive(record)}
                                        title={record.active ? "Nonaktifkan" : "Aktifkan"}
                                        className={`h-8 w-8 rounded-lg bg-panel-alt border border-line grid place-items-center transition disabled:opacity-50 ${
                                          record.active
                                            ? "text-muted hover:border-amber-brand hover:text-amber-brand"
                                            : "text-lime-brand hover:border-lime-brand"
                                        }`}
                                      >
                                        {isToggling ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : record.active ? (
                                          <UserX className="w-3.5 h-3.5" />
                                        ) : (
                                          <UserCheck className="w-3.5 h-3.5" />
                                        )}
                                      </button>

                                      {isConfirming ? (
                                        <div className="inline-flex items-center gap-1.5 bg-danger/10 border border-danger/35 rounded-lg px-2 py-1">
                                          <span className="text-xs text-[#ffb4b4] font-medium">Hapus?</span>
                                          <button
                                            type="button"
                                            disabled={isDeleting}
                                            onClick={() => void handleConfirmDeleteLocal(record.username)}
                                            className="h-7 px-2.5 rounded bg-danger text-white text-xs font-bold inline-flex items-center gap-1"
                                          >
                                            Ya
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteUsername(null)}
                                            className="h-7 px-2 rounded bg-panel-alt border border-line text-xs text-muted hover:text-ink"
                                          >
                                            Batal
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteUsername(record.username)}
                                          aria-label={`Hapus ${record.username}`}
                                          className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-danger hover:text-danger text-muted grid place-items-center transition"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* TAB 3: GLOBAL BRAND LOGO & GAME LOADING MP4 (SuperAdmin only) */}
      {isSuper && activeTab === "logo" && (
        <div className="space-y-6">
          <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <ImageIcon className="w-5 h-5 text-lime-brand shrink-0" />
                  <h2 className="font-display font-bold text-base sm:text-lg text-white">
                    Logo Aplikasi LENTERA GURU
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-2xl">
                  Unggah logo baru (PNG, JPG, atau WebP, maks. 2 MB) untuk mengganti logo di halaman
                  login, sidebar, header seluler, portal ujian siswa, dan ikon tab browser secara
                  langsung.
                </p>
              </div>
              <span
                className={`self-start shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  hasCustomLogo
                    ? "bg-lime-brand/12 text-lime-brand border-lime-brand/35"
                    : "bg-amber-brand/12 text-amber-brand border-amber-brand/35"
                }`}
              >
                {hasCustomLogo ? "Logo Kustom Aktif" : "Logo Bawaan Aktif"}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Square Preview */}
              <div className="lg:col-span-5 space-y-3">
                <div className="aspect-square w-full max-w-[300px] mx-auto lg:mx-0 rounded-2xl border border-amber-400/45 bg-[#21090c] overflow-hidden shadow-[0_0_28px_rgba(251,191,36,0.16)] grid place-items-center">
                  <img
                    src={logoUrl}
                    alt="Pratinjau logo LENTERA GURU"
                    className="w-full h-full object-cover block"
                  />
                </div>
                {hasCustomLogo && (logoUpdatedAt || logoUpdatedBy) && (
                  <div className="text-[11px] text-muted space-y-0.5">
                    {logoUpdatedBy && (
                      <div>
                        Diunggah oleh: <span className="text-ink font-medium">{logoUpdatedBy}</span>
                      </div>
                    )}
                    {logoUpdatedAt && (
                      <div>
                        Terakhir diubah:{" "}
                        <span className="text-ink font-medium">
                          {new Date(logoUpdatedAt).toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Live Size Previews + Actions */}
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-panel-alt border border-line rounded-2xl p-4 sm:p-5 space-y-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">
                    Pratinjau Tampilan di Aplikasi
                  </div>
                  <div className="space-y-4">
                    <div className="pb-3 border-b border-line/70">
                      <div className="text-[11px] text-muted mb-2">Halaman Login</div>
                      <LenteraBrand size="lg" subtitle="Perangkat · Soal · Materi · Game · Refleksi" />
                    </div>
                    <div className="pb-3 border-b border-line/70">
                      <div className="text-[11px] text-muted mb-2">Sidebar Desktop</div>
                      <LenteraBrand size="md" subtitle="Portal Guru SD" />
                    </div>
                    <div>
                      <div className="text-[11px] text-muted mb-2">Header Seluler</div>
                      <LenteraBrand size="sm" subtitle="Portal Guru SD" />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      if (!ALLOWED_BRAND_LOGO_MIMES.has(file.type)) {
                        onNotify("Format tidak didukung. Gunakan file PNG, JPG, atau WebP.", "error");
                        return;
                      }
                      if (file.size <= 0 || file.size > MAX_BRAND_LOGO_BYTES) {
                        onNotify("Ukuran file logo maksimal 2 MB.", "error");
                        return;
                      }
                      setUploadingLogo(true);
                      try {
                        const token = await getAuthToken();
                        if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
                        const msg = await uploadLogo(token, file);
                        setConfirmResetLogo(false);
                        onNotify(msg, "success");
                      } catch (err) {
                        onNotify(
                          err instanceof Error ? err.message : "Gagal mengunggah logo baru.",
                          "error"
                        );
                      } finally {
                        setUploadingLogo(false);
                      }
                    }}
                  />

                  <button
                    type="button"
                    disabled={uploadingLogo || resettingLogo}
                    onClick={() => logoInputRef.current?.click()}
                    className="h-11 px-5 rounded-xl bg-lime-brand hover:bg-lime-300 text-obsidian text-sm font-bold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                  >
                    {uploadingLogo ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {uploadingLogo ? "Mengunggah..." : "Upload Logo Baru"}
                  </button>

                  {hasCustomLogo && !confirmResetLogo && (
                    <button
                      type="button"
                      disabled={uploadingLogo || resettingLogo}
                      onClick={() => setConfirmResetLogo(true)}
                      className="h-11 px-4 rounded-xl bg-panel-alt border border-line hover:border-amber-brand hover:text-amber-brand text-ink text-sm font-semibold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Kembali Semula
                    </button>
                  )}

                  {hasCustomLogo && confirmResetLogo && (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={resettingLogo}
                        onClick={async () => {
                          setResettingLogo(true);
                          try {
                            const token = await getAuthToken();
                            if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
                            const msg = await resetLogo(token);
                            setConfirmResetLogo(false);
                            onNotify(msg, "success");
                          } catch (err) {
                            onNotify(
                              err instanceof Error ? err.message : "Gagal mengembalikan logo bawaan.",
                              "error"
                            );
                          } finally {
                            setResettingLogo(false);
                          }
                        }}
                        className="h-11 px-4 rounded-xl bg-danger hover:bg-rose-600 text-white text-sm font-bold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                      >
                        {resettingLogo ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RotateCcw className="w-4 h-4" />
                        )}
                        Ya, Kembali Semula
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetLogo(false)}
                        className="h-11 px-4 rounded-xl bg-panel-alt border border-line text-muted hover:text-ink text-sm font-semibold transition cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-sky-500/8 border border-sky-500/25 p-3.5 text-xs text-muted leading-relaxed space-y-1">
                  <div className="font-semibold text-sky-brand">Tips &amp; Catatan Logo</div>
                  <p>
                    Rekomendasi gambar berbentuk <strong>persegi (1:1)</strong>, misalnya 512×512
                    atau 1024×1024 piksel agar tidak terpotong.
                  </p>
                  <p>
                    Logo bawaan: <code className="text-ink">{DEFAULT_BRAND_LOGO_URL}</code>
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <Film className="w-5 h-5 text-amber-brand shrink-0" />
                  <h2 className="font-display font-bold text-base sm:text-lg text-white">
                    Video Loading Screen Game Interaktif (MP4)
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-2xl">
                  Unggah video MP4 pendek (maks. 5 MB) yang diputar otomatis saat guru atau siswa
                  membuka menu <strong>Game Interaktif</strong> sambil menunggu arena 3D dimuat.
                </p>
              </div>
              <span
                className={`self-start shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  hasCustomLoadingVideo
                    ? "bg-lime-brand/12 text-lime-brand border-lime-brand/35"
                    : "bg-amber-brand/12 text-amber-brand border-amber-brand/35"
                }`}
              >
                {hasCustomLoadingVideo ? "Video Kustom Aktif" : "Video Bawaan Aktif"}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Video Preview */}
              <div className="lg:col-span-5 space-y-3">
                <div className="w-full max-w-[260px] aspect-[9/16] mx-auto lg:mx-0 rounded-2xl border border-line bg-white overflow-hidden shadow-lg grid place-items-center">
                  <video
                    key={loadingVideoUrl}
                    src={loadingVideoUrl}
                    controls
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain bg-white"
                  />
                </div>
                {hasCustomLoadingVideo && (loadingVideoUpdatedAt || loadingVideoUpdatedBy) && (
                  <div className="text-[11px] text-muted space-y-0.5">
                    {loadingVideoUpdatedBy && (
                      <div>
                        Diunggah oleh:{" "}
                        <span className="text-ink font-medium">{loadingVideoUpdatedBy}</span>
                      </div>
                    )}
                    {loadingVideoUpdatedAt && (
                      <div>
                        Terakhir diubah:{" "}
                        <span className="text-ink font-medium">
                          {new Date(loadingVideoUpdatedAt).toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Actions & Guidelines */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      if (!ALLOWED_LOADING_VIDEO_MIMES.has(file.type)) {
                        onNotify("Format tidak didukung. Gunakan file video MP4.", "error");
                        return;
                      }
                      if (file.size <= 0 || file.size > MAX_LOADING_VIDEO_BYTES) {
                        onNotify("Ukuran video MP4 maksimal 5 MB.", "error");
                        return;
                      }
                      setUploadingVideo(true);
                      try {
                        const token = await getAuthToken();
                        if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
                        const msg = await uploadLoadingVideo(token, file);
                        setConfirmResetVideo(false);
                        onNotify(msg, "success");
                      } catch (err) {
                        onNotify(
                          err instanceof Error ? err.message : "Gagal mengunggah video loading MP4.",
                          "error"
                        );
                      } finally {
                        setUploadingVideo(false);
                      }
                    }}
                  />

                  <button
                    type="button"
                    disabled={uploadingVideo || resettingVideo}
                    onClick={() => videoInputRef.current?.click()}
                    className="h-11 px-5 rounded-xl bg-amber-brand hover:bg-amber-300 text-obsidian text-sm font-bold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                  >
                    {uploadingVideo ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {uploadingVideo ? "Mengunggah..." : "Upload Video MP4"}
                  </button>

                  {hasCustomLoadingVideo && !confirmResetVideo && (
                    <button
                      type="button"
                      disabled={uploadingVideo || resettingVideo}
                      onClick={() => setConfirmResetVideo(true)}
                      className="h-11 px-4 rounded-xl bg-panel-alt border border-line hover:border-amber-brand hover:text-amber-brand text-ink text-sm font-semibold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Kembali Semula
                    </button>
                  )}

                  {hasCustomLoadingVideo && confirmResetVideo && (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={resettingVideo}
                        onClick={async () => {
                          setResettingVideo(true);
                          try {
                            const token = await getAuthToken();
                            if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
                            const msg = await resetLoadingVideo(token);
                            setConfirmResetVideo(false);
                            onNotify(msg, "success");
                          } catch (err) {
                            onNotify(
                              err instanceof Error
                                ? err.message
                                : "Gagal mengembalikan video loading bawaan.",
                              "error"
                            );
                          } finally {
                            setResettingVideo(false);
                          }
                        }}
                        className="h-11 px-4 rounded-xl bg-danger hover:bg-rose-600 text-white text-sm font-bold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                      >
                        {resettingVideo ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RotateCcw className="w-4 h-4" />
                        )}
                        Ya, Kembali Semula
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetVideo(false)}
                        className="h-11 px-4 rounded-xl bg-panel-alt border border-line text-muted hover:text-ink text-sm font-semibold transition cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-sky-500/8 border border-sky-500/25 p-3.5 text-xs text-muted leading-relaxed space-y-1">
                  <div className="font-semibold text-sky-brand">Tips &amp; Catatan Video</div>
                  <p>
                    Gunakan durasi singkat <strong>3–6 detik</strong> dengan format MP4 (H.264),
                    maks. <strong>5 MB</strong>, agar tetap cepat dibuka di jaringan sekolah.
                  </p>
                  <p>
                    Video bawaan: <code className="text-ink">{DEFAULT_LOADING_VIDEO_URL}</code>
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <Film className="w-5 h-5 text-lime-brand shrink-0" />
                  <h2 className="font-display font-bold text-base sm:text-lg text-white">
                    Video Pembuka Awal Aplikasi (Hanya Pertama Kali)
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-muted leading-relaxed max-w-2xl">
                  Video animasi logo Lentera Guru yang diputar{" "}
                  <strong>hanya satu kali</strong> saat guru membuka link aplikasi pertama kali
                  dalam satu sesi. Anda dapat menggantinya dengan video MP4 kustom (maks. 5 MB) yang
                  otomatis dikompres server, atau mengembalikan ke video bawaan kapan saja.
                </p>
              </div>
              <span
                className={`self-start shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  hasCustomSplashVideo
                    ? "bg-lime-brand/12 text-lime-brand border-lime-brand/35"
                    : "bg-amber-brand/12 text-amber-brand border-amber-brand/35"
                }`}
              >
                {hasCustomSplashVideo ? "Video Kustom Aktif" : "Video Bawaan Aktif"}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Splash Preview */}
              <div className="lg:col-span-5 space-y-3">
                <div className="w-full max-w-[340px] aspect-square mx-auto lg:mx-0 rounded-2xl border border-amber-400/25 bg-[#1c060a] overflow-hidden shadow-lg grid place-items-center">
                  <video
                    key={splashVideoUrl}
                    src={splashVideoUrl}
                    poster="/assets/lentera-logo-boot.webp"
                    controls
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain bg-[#1c060a]"
                  />
                </div>
                {hasCustomSplashVideo && (splashVideoUpdatedAt || splashVideoUpdatedBy) && (
                  <div className="text-[11px] text-muted space-y-0.5">
                    {splashVideoUpdatedBy && (
                      <div>
                        Diunggah oleh:{" "}
                        <span className="text-ink font-medium">{splashVideoUpdatedBy}</span>
                      </div>
                    )}
                    {splashVideoUpdatedAt && (
                      <div>
                        Terakhir diubah:{" "}
                        <span className="text-ink font-medium">
                          {new Date(splashVideoUpdatedAt).toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Actions & Guidelines */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={splashInputRef}
                    type="file"
                    accept="video/mp4"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      if (!ALLOWED_LOADING_VIDEO_MIMES.has(file.type)) {
                        onNotify("Format tidak didukung. Gunakan file video MP4.", "error");
                        return;
                      }
                      if (file.size <= 0 || file.size > MAX_LOADING_VIDEO_BYTES) {
                        onNotify("Ukuran video MP4 maksimal 5 MB.", "error");
                        return;
                      }
                      setUploadingSplash(true);
                      try {
                        const token = await getAuthToken();
                        if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
                        const msg = await uploadSplashVideo(token, file);
                        setConfirmResetSplash(false);
                        onNotify(msg, "success");
                      } catch (err) {
                        onNotify(
                          err instanceof Error
                            ? err.message
                            : "Gagal mengunggah video pembuka awal.",
                          "error"
                        );
                      } finally {
                        setUploadingSplash(false);
                      }
                    }}
                  />

                  <button
                    type="button"
                    disabled={uploadingSplash || resettingSplash}
                    onClick={() => splashInputRef.current?.click()}
                    className="h-11 px-5 rounded-xl bg-lime-brand hover:bg-lime-300 text-obsidian text-sm font-bold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                  >
                    {uploadingSplash ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {uploadingSplash ? "Mengompres & Mengunggah..." : "Upload Video Pembuka MP4"}
                  </button>

                  {hasCustomSplashVideo && !confirmResetSplash && (
                    <button
                      type="button"
                      disabled={uploadingSplash || resettingSplash}
                      onClick={() => setConfirmResetSplash(true)}
                      className="h-11 px-4 rounded-xl bg-panel-alt border border-line hover:border-amber-brand hover:text-amber-brand text-ink text-sm font-semibold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Kembali Semula
                    </button>
                  )}

                  {hasCustomSplashVideo && confirmResetSplash && (
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={resettingSplash}
                        onClick={async () => {
                          setResettingSplash(true);
                          try {
                            const token = await getAuthToken();
                            if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
                            const msg = await resetSplashVideo(token);
                            setConfirmResetSplash(false);
                            onNotify(msg, "success");
                          } catch (err) {
                            onNotify(
                              err instanceof Error
                                ? err.message
                                : "Gagal mengembalikan video pembuka awal bawaan.",
                              "error"
                            );
                          } finally {
                            setResettingSplash(false);
                          }
                        }}
                        className="h-11 px-4 rounded-xl bg-danger hover:bg-rose-600 text-white text-sm font-bold inline-flex items-center gap-2 transition disabled:opacity-60 cursor-pointer"
                      >
                        {resettingSplash ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RotateCcw className="w-4 h-4" />
                        )}
                        Ya, Kembali Semula
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetSplash(false)}
                        className="h-11 px-4 rounded-xl bg-panel-alt border border-line text-muted hover:text-ink text-sm font-semibold transition cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-sky-500/8 border border-sky-500/25 p-3.5 text-xs text-muted leading-relaxed space-y-1">
                  <div className="font-semibold text-sky-brand">Tips &amp; Catatan</div>
                  <p>
                    Video <strong>hanya muncul sekali</strong> saat pembukaan pertama tiap sesi,
                    otomatis dilewati pada tautan ujian CBT siswa, dan dilengkapi tombol{" "}
                    <strong>Lewati</strong>.
                  </p>
                  <p>
                    Video bawaan: <code className="text-ink">{DEFAULT_SPLASH_VIDEO_URL}</code>
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB: LIVE USER PRESENCE (SuperAdmin only) */}
      {isSuper && activeTab === "presence" && (
        <div className="space-y-5">
          {/* Neon Router Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative overflow-hidden rounded-2xl border border-[#22ff66]/30 bg-[#04091b] p-5 flex items-center gap-5 shadow-[0_0_24px_rgba(34,255,102,0.08)]">
              <PresenceStatusBadge online size="md" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#6bff8f]">
                  Sedang Online
                </div>
                <div className="font-display font-extrabold text-3xl text-white mt-0.5 tabular-nums">
                  {effectivePresenceSummary.onlineCount}
                </div>
                <p className="text-xs text-muted mt-1 leading-relaxed">
                  Tetap hijau selama web terbuka (kirim sinyal tiap 30 detik meski diam).
                </p>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-[#ff4444]/30 bg-[#04091b] p-5 flex items-center gap-5 shadow-[0_0_24px_rgba(255,59,59,0.08)]">
              <PresenceStatusBadge online={false} size="md" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#ff6b6b]">
                  Sedang Offline
                </div>
                <div className="font-display font-extrabold text-3xl text-white mt-0.5 tabular-nums">
                  {effectivePresenceSummary.offlineCount}
                </div>
                <p className="text-xs text-muted mt-1 leading-relaxed">
                  Berubah merah saat keluar, tutup tab, tidak terhubung lebih dari 90 detik, atau belum login.
                </p>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="bg-panel border border-line rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
                  <Wifi className="w-5 h-5 text-[#6bff8f] shrink-0" />
                  Pantauan Pengguna Online / Offline
                </h2>
                <p className="text-xs sm:text-sm text-muted mt-0.5">
                  Diperbarui otomatis setiap 15 detik (mencakup semua akun buatan SuperAdmin &amp; Admin Sekolah). Total:{" "}
                  <strong className="text-ink tabular-nums">{effectivePresenceSummary.totalCount}</strong>{" "}
                  akun.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void loadPresence(false);
                  void loadEmails();
                  void loadLocals();
                }}
                disabled={loadingPresence}
                className="h-10 px-4 rounded-xl bg-panel-alt border border-line hover:border-lime-brand/60 text-xs sm:text-sm font-bold text-ink inline-flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${loadingPresence ? "animate-spin" : ""}`} />
                Segarkan
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="inline-flex p-1 rounded-xl bg-panel-alt border border-line gap-1 shrink-0">
                {(
                  [
                    { id: "all", label: `Semua (${effectivePresenceSummary.totalCount})` },
                    { id: "online", label: `Online (${effectivePresenceSummary.onlineCount})` },
                    { id: "offline", label: `Offline (${effectivePresenceSummary.offlineCount})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPresenceFilter(item.id)}
                    className={`h-8 px-3 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      presenceFilter === item.id
                        ? item.id === "online"
                          ? "bg-[#22ff66]/20 text-[#6bff8f] ring-1 ring-[#22ff66]/40"
                          : item.id === "offline"
                            ? "bg-[#ff4444]/20 text-[#ff6b6b] ring-1 ring-[#ff4444]/40"
                            : "bg-lime-brand text-obsidian"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative flex-1">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={presenceSearch}
                  onChange={(e) => setPresenceSearch(e.target.value)}
                  placeholder="Cari nama sekolah, nama admin/guru, peran, atau email/username..."
                  className={`${inputCls} pl-10 h-10`}
                />
              </div>
            </div>

            {presenceError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs sm:text-sm text-rose-200">
                {presenceError}
              </div>
            )}

            {loadingPresence && presenceUsers.length === 0 ? (
              <div className="py-12 text-center text-muted text-sm flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-lime-brand" />
                Memuat status pengguna...
              </div>
            ) : filteredPresenceUsers.length === 0 ? (
              <div className="py-12 px-4 text-center rounded-2xl bg-[#04091b]/70 border border-line/70 space-y-2">
                <p className="text-sm font-semibold text-white">
                  {presenceUsers.length === 0
                    ? "Belum ada aktivitas pengguna yang tercatat."
                    : "Tidak ada akun yang cocok dengan filter pencarian."}
                </p>
                <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
                  {presenceUsers.length === 0
                    ? "Begitu admin sekolah, kepala sekolah, atau guru membuka web ini, nama sekolah dan status neon ONLINE/OFFLINE akan langsung muncul di sini."
                    : "Coba ubah kata kunci pencarian atau pilih filter Semua."}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredPresenceUsers.map((u) => {
                  const displaySchool = u.schoolName || (u.role === "superadmin" ? "SDN SUKOMORO 1" : "Tanpa Sekolah");
                  const identityText = u.provider === "google" ? u.email : u.username;
                  return (
                    <div
                      key={u.accountKey}
                      className={`rounded-2xl border bg-[#04091b] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-4 transition ${
                        u.isOnline
                          ? "border-[#22ff66]/30 shadow-[0_0_18px_rgba(34,255,102,0.06)]"
                          : "border-[#ff4444]/25"
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <PresenceStatusBadge online={u.isOnline} size="sm" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-display font-bold text-sm sm:text-base text-white truncate">
                              {displaySchool} — {u.name}
                            </span>
                            <span className={`text-[11px] font-bold ${roleColor(u.role)}`}>
                              {roleLabel(u.role)}
                            </span>
                            <span className="text-[11px] text-muted">
                              · {u.provider === "google" ? "Google" : "Username"}
                            </span>
                          </div>
                          {identityText && (
                            <div className="text-xs text-muted truncate">{identityText}</div>
                          )}
                        </div>
                      </div>

                      <div className="sm:text-right pl-16 sm:pl-0 shrink-0 space-y-0.5">
                        <div
                          className={`text-xs font-bold font-mono tracking-wide ${
                            u.isOnline ? "text-[#6bff8f]" : "text-[#ff6b6b]"
                          }`}
                        >
                          {u.isOnline ? "SEDANG ONLINE" : "OFFLINE"}
                        </div>
                        <div className="text-xs text-ink/90">
                          {u.isOnline
                            ? `Aktif ${formatPresenceRelative(u.lastSeenMs, presenceServerTime)}`
                            : u.lastSeenMs > 0
                              ? `Terakhir aktif ${formatPresenceRelative(u.lastSeenMs, presenceServerTime)}`
                              : "Belum login di versi terbaru"}
                        </div>
                        <div className="text-[11px] text-muted font-mono">
                          {u.lastSeenMs > 0 ? formatPresenceTimestamp(u.lastSeenAt) : "—"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
