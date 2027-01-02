import React, { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  FolderOpen,
  FolderTree,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Save,
  Trash2,
  Unlink,
} from "lucide-react";
import { EngineMode, GoogleUserProfile, ServerAiSettings } from "../types";
import { saveGlobalEngineMode } from "../utils/allowedUsers";
import {
  deleteDriveFile,
  DriveAuthError,
  DriveSavedFile,
  listAppDriveFiles,
} from "../utils/googleDrive";
import { ADMIN_DRIVE_WA_GUIDE } from "../utils/adminDriveGuide";
import { copyTextSafe, safeHttpsUrl } from "../utils/sanitize";
import {
  buildAppsScriptTemplate,
  disconnectSchoolDrive,
  fetchSchoolDriveStatus,
  generateRandomSchoolDriveSecret,
  saveSchoolDriveConfig,
  SchoolDriveStatus,
  testSchoolDriveConnection,
} from "../utils/schoolDrive";

interface DriveSettingsSectionProps {
  user: GoogleUserProfile;
  accessToken: string;
  aiSettings: ServerAiSettings;
  getAuthToken: () => Promise<string | null>;
  onAiSettingsUpdated: (next: ServerAiSettings) => void;
  onAuthExpired: (message?: string) => void;
  onConnectDrive: () => void;
  onSignOut: () => void;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition";
const labelCls = "text-xs font-semibold text-muted";

export const DriveSettingsSection: React.FC<DriveSettingsSectionProps> = ({
  user,
  accessToken,
  aiSettings,
  getAuthToken,
  onAiSettingsUpdated,
  onAuthExpired,
  onConnectDrive,
  onSignOut,
  onNotify,
}) => {
  const [files, setFiles] = useState<DriveSavedFile[]>([]);
  const [folderUrl, setFolderUrl] = useState("");
  const [loadingFiles, setLoadingFiles] = useState(Boolean(accessToken));
  const [filesError, setFilesError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [engineMode, setEngineMode] = useState<EngineMode>(aiSettings.engineMode);
  const [savingEngine, setSavingEngine] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  // School-Shared Google Drive state
  const isSuperAdmin = user.role === "superadmin";
  const isSchoolAdmin = user.role === "admin_sekolah";
  const canConfigureSchoolDrive = isSuperAdmin || isSchoolAdmin;
  const driveConnected = Boolean(accessToken);

  const [targetSchoolId, setTargetSchoolId] = useState<string>(user.schoolId || "");
  const [schoolDrive, setSchoolDrive] = useState<SchoolDriveStatus | null>(null);
  const [loadingSchoolDrive, setLoadingSchoolDrive] = useState(false);
  const [scriptUrlInput, setScriptUrlInput] = useState("");
  const [secretInput, setSecretInput] = useState("");
  const [rootFolderInput, setRootFolderInput] = useState("");
  const [savingSchoolDrive, setSavingSchoolDrive] = useState(false);
  const [testingSchoolDrive, setTestingSchoolDrive] = useState(false);
  const [disconnectingSchoolDrive, setDisconnectingSchoolDrive] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [showScriptCode, setShowScriptCode] = useState(false);

  const loadSchoolDrive = useCallback(
    async (overrideSchoolId?: string) => {
      setLoadingSchoolDrive(true);
      try {
        const authToken = await getAuthToken();
        if (!authToken) return;
        const sid = isSuperAdmin ? overrideSchoolId ?? targetSchoolId : undefined;
        const status = await fetchSchoolDriveStatus(authToken, sid || undefined);
        setSchoolDrive(status);
        setRootFolderInput(status.rootFolderName || "");
        if (isSuperAdmin && !targetSchoolId && status.schoolId) {
          setTargetSchoolId(status.schoolId);
        }
      } catch (err) {
        onNotify(
          err instanceof Error ? err.message : "Gagal memeriksa status Drive Sekolah.",
          "error"
        );
      } finally {
        setLoadingSchoolDrive(false);
      }
    },
    [getAuthToken, isSuperAdmin, onNotify, targetSchoolId]
  );

  useEffect(() => {
    void loadSchoolDrive();
  }, [loadSchoolDrive]);

  useEffect(() => {
    setEngineMode(aiSettings.engineMode);
  }, [aiSettings.engineMode]);

  const handleGenerateSecret = () => {
    const generated = generateRandomSchoolDriveSecret();
    setSecretInput(generated);
    setShowScriptCode(true);
    onNotify("Kode rahasia baru dibuat. Klik Salin Kode Apps Script lalu tempel di Google Sekolah.", "info");
  };

  const handleCopyAppsScript = async () => {
    const code = buildAppsScriptTemplate(secretInput || (schoolDrive?.hasSecret ? "KODE_RAHASIA_LAMA_ANDA" : ""));
    const ok = await copyTextSafe(code);
    onNotify(
      ok
        ? "Kode Google Apps Script disalin. Tempel di https://script.google.com memakai akun Google Sekolah."
        : "Gagal menyalin kode. Silakan salin manual dari kotak kode.",
      ok ? "success" : "error"
    );
  };

  const handleSaveSchoolDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfigureSchoolDrive) return;
    setSavingSchoolDrive(true);
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        onAuthExpired("Sesi login berakhir. Silakan masuk kembali.");
        return;
      }
      const res = await saveSchoolDriveConfig(authToken, {
        schoolId: isSuperAdmin ? targetSchoolId : undefined,
        scriptUrl: scriptUrlInput.trim(),
        secretToken: secretInput.trim() || undefined,
        rootFolderName: rootFolderInput.trim(),
        enabled: true,
      });
      setScriptUrlInput("");
      setSecretInput("");
      setShowScriptCode(false);
      onNotify(res.message, "success");
      await loadSchoolDrive(isSuperAdmin ? targetSchoolId : undefined);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal menghubungkan Google Drive Sekolah.",
        "error"
      );
    } finally {
      setSavingSchoolDrive(false);
    }
  };

  const handleTestSchoolDrive = async () => {
    if (!canConfigureSchoolDrive) return;
    setTestingSchoolDrive(true);
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        onAuthExpired("Sesi login berakhir. Silakan masuk kembali.");
        return;
      }
      const res = await testSchoolDriveConnection(
        authToken,
        isSuperAdmin ? targetSchoolId : undefined
      );
      onNotify(res.message, "success");
      await loadSchoolDrive(isSuperAdmin ? targetSchoolId : undefined);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Tes koneksi gagal.", "error");
    } finally {
      setTestingSchoolDrive(false);
    }
  };

  const handleDisconnectSchoolDrive = async () => {
    if (!canConfigureSchoolDrive) return;
    setDisconnectingSchoolDrive(true);
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        onAuthExpired("Sesi login berakhir. Silakan masuk kembali.");
        return;
      }
      const msg = await disconnectSchoolDrive(
        authToken,
        isSuperAdmin ? targetSchoolId : undefined
      );
      setConfirmDisconnect(false);
      onNotify(msg, "info");
      await loadSchoolDrive(isSuperAdmin ? targetSchoolId : undefined);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal memutus koneksi.", "error");
    } finally {
      setDisconnectingSchoolDrive(false);
    }
  };

  const loadFiles = useCallback(async () => {
    if (!accessToken) {
      setFiles([]);
      setFolderUrl("");
      setLoadingFiles(false);
      return;
    }
    setLoadingFiles(true);
    setFilesError("");
    try {
      const result = await listAppDriveFiles(accessToken);
      setFiles(result.files);
      setFolderUrl(result.folderUrl);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onAuthExpired(err.message);
        return;
      }
      setFilesError(
        err instanceof Error ? err.message : "Gagal memuat daftar file dari Google Drive."
      );
    } finally {
      setLoadingFiles(false);
    }
  }, [accessToken, onAuthExpired]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const handleConfirmDelete = async (file: DriveSavedFile) => {
    if (!accessToken) return;
    setDeletingId(file.id);
    try {
      await deleteDriveFile(accessToken, file.id);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      setConfirmDeleteId(null);
      onNotify(`"${file.name}" dihapus dari Google Drive.`, "info");
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onAuthExpired(err.message);
        return;
      }
      onNotify(
        err instanceof Error ? err.message : "Gagal menghapus file dari Google Drive.",
        "error"
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveEngine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSavingEngine(true);
    try {
      const authToken = await getAuthToken();
      if (!authToken) {
        onAuthExpired("Sesi login berakhir. Silakan masuk kembali.");
        return;
      }

      // Sync to Firestore when logged in via Google (fails silently for local accounts)
      if (user.provider === "google") {
        await saveGlobalEngineMode(engineMode);
      }

      const res = await fetch("/api/settings/engine", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ engineMode }),
      });
      if (res.status === 401) {
        onAuthExpired("Sesi login berakhir. Silakan masuk kembali.");
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Gagal menyimpan prioritas mesin AI.");
      }
      onAiSettingsUpdated({
        engineMode: data.engineMode || engineMode,
        geminiReady: aiSettings.geminiReady,
        groqReady: aiSettings.groqReady,
      });
      onNotify(data.message || "Prioritas mesin AI disimpan.", "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan pengaturan AI.", "error");
    } finally {
      setSavingEngine(false);
    }
  };

  const safeFolderUrl = safeHttpsUrl(folderUrl);

  const formatDate = (iso?: string) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "-";
    }
  };

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-brand">
            Koneksi &amp; Preferensi
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-1.5">
            Google <span className="text-lime-brand">Drive</span> &amp; Pengaturan
          </h1>
        </div>

        {driveConnected && (
          <button
            type="button"
            onClick={() => void loadFiles()}
            disabled={loadingFiles}
            className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-2 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingFiles ? "animate-spin" : ""}`} />
            Muat Ulang Drive
          </button>
        )}
      </div>

      {/* Connected Account */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {safeHttpsUrl(user.photoURL) && !avatarFailed ? (
            <img
              src={safeHttpsUrl(user.photoURL)}
              alt={user.displayName || user.email || user.username}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-12 h-12 rounded-full object-cover border border-line shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-lime-brand/15 border border-lime-brand/40 text-lime-brand font-display font-bold text-lg grid place-items-center shrink-0">
              {(user.displayName || user.email || user.username || "G").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-display font-bold text-base text-white truncate">
              {user.displayName || "Pengguna"}
            </div>
            <div className="text-xs text-muted truncate">
              {user.provider === "local"
                ? `Akun Username · ${user.username}`
                : user.email}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {safeFolderUrl && (
            <a
              href={safeFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3.5 rounded-full bg-sky-brand text-[#061826] font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Buka Folder Drive
            </a>
          )}
          <button
            type="button"
            onClick={onConnectDrive}
            className="h-9 px-3.5 rounded-full bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink transition whitespace-nowrap"
          >
            {driveConnected ? "Ganti Akun Drive" : "Hubungkan Google Drive"}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="h-9 px-3.5 rounded-full bg-panel-alt border border-danger/40 hover:bg-danger/10 text-xs font-semibold text-danger inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </section>

      {/* School-Shared Google Drive (1 Account for All Teachers in School) */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <Building2 className="w-5 h-5 text-lime-brand shrink-0" />
              <h2 className="font-display font-bold text-base sm:text-lg text-white">
                Google Drive Bersama Sekolah (1 Akun untuk Semua Guru)
              </h2>
            </div>
            <p className="text-sm text-muted max-w-2xl">
              Cukup diatur 1 kali oleh <strong className="text-ink">Admin Sekolah</strong>. Semua
              guru (baik login username maupun Google) otomatis menyimpan dokumen ke 1 Drive
              sekolah dengan folder rapi per menu &amp; kelas tanpa perlu login Google lagi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {schoolDrive?.configured ? (
              <span className="h-8 px-3 rounded-full bg-lime-brand/15 border border-lime-brand/40 text-lime-brand text-xs font-bold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Drive Sekolah Aktif
              </span>
            ) : (
              <span className="h-8 px-3 rounded-full bg-panel-alt border border-line text-muted text-xs font-semibold inline-flex items-center gap-1.5">
                {loadingSchoolDrive ? "Memeriksa..." : "Belum Diatur"}
              </span>
            )}
            {safeHttpsUrl(schoolDrive?.rootFolderUrl) && (
              <a
                href={safeHttpsUrl(schoolDrive?.rootFolderUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-full bg-sky-brand text-[#061826] font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Buka Folder Sekolah
              </a>
            )}
          </div>
        </div>

        {/* Auto-subfolder structure preview */}
        <div className="rounded-xl bg-panel-alt/60 border border-line p-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <FolderTree className="w-3.5 h-3.5 text-amber-brand shrink-0" />
            Struktur Folder Otomatis:
          </span>
          <span className="font-mono text-[11px] text-lime-brand/90">
            {schoolDrive?.rootFolderName || "Lentera Guru - Sekolah"} / Modul Ajar / Kelas 4
          </span>
          <span className="font-mono text-[11px] text-sky-brand/90">Bank Soal / Kelas 5</span>
          <span className="font-mono text-[11px] text-amber-brand/90">Kepala Sekolah / Perencanaan</span>
          <span className="font-mono text-[11px] text-ink/80">Jurnal Refleksi / Kelas 4</span>
        </div>

        {canConfigureSchoolDrive ? (
          <form onSubmit={handleSaveSchoolDrive} className="space-y-4 pt-1">
            {isSuperAdmin && schoolDrive?.schools && schoolDrive.schools.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sd_school_select" className={labelCls}>
                  Pilih Sekolah (Mode SuperAdmin)
                </label>
                <select
                  id="sd_school_select"
                  value={targetSchoolId}
                  onChange={(e) => {
                    const nextSid = e.target.value;
                    setTargetSchoolId(nextSid);
                    setScriptUrlInput("");
                    setSecretInput("");
                    setConfirmDisconnect(false);
                    void loadSchoolDrive(nextSid);
                  }}
                  className={inputCls}
                >
                  <option value="">-- Pilih Sekolah --</option>
                  {schoolDrive.schools.map((s) => (
                    <option key={s.schoolId} value={s.schoolId}>
                      {s.schoolName} ({s.schoolId})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="rounded-xl bg-[#0d1829] border border-sky-brand/30 p-4 space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <div className="font-bold text-white flex flex-wrap items-center justify-between gap-2">
                <span>Cara Hubungkan 1 Kali (±3 menit, gratis tanpa expired):</span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateSecret}
                    className="h-7 px-3 rounded-lg bg-panel-alt border border-line hover:border-amber-brand text-amber-brand text-[11px] font-semibold inline-flex items-center gap-1 transition"
                  >
                    <KeyRound className="w-3 h-3" />
                    Buat Kode Acak
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyAppsScript()}
                    className="h-7 px-3 rounded-lg bg-sky-brand/15 border border-sky-brand/40 hover:bg-sky-brand/25 text-sky-brand text-[11px] font-semibold inline-flex items-center gap-1 transition"
                  >
                    <Copy className="w-3 h-3" />
                    Salin Kode Apps Script
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextSafe(ADMIN_DRIVE_WA_GUIDE);
                      onNotify(
                        ok
                          ? "Panduan WhatsApp untuk Admin Sekolah disalin! Tinggal tempel & kirim."
                          : "Gagal menyalin panduan WA.",
                        ok ? "success" : "error"
                      );
                    }}
                    className="h-7 px-3 rounded-lg bg-emerald-500/15 border border-emerald-400/40 hover:bg-emerald-500/25 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                  >
                    <Copy className="w-3 h-3" />
                    Salin Panduan WA
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowScriptCode((prev) => !prev)}
                    className="h-7 px-2.5 rounded-lg bg-panel-alt border border-line text-muted hover:text-ink text-[11px] font-semibold transition"
                  >
                    {showScriptCode ? "Sembunyikan Kode" : "Lihat Kode"}
                  </button>
                </div>
              </div>
              <ol className="list-decimal list-inside space-y-1">
                <li>
                  Buka{" "}
                  <a
                    href="https://script.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-brand underline hover:text-white"
                  >
                    script.google.com
                  </a>{" "}
                  menggunakan <strong className="text-white">akun Google Sekolah</strong>, lalu klik{" "}
                  <strong className="text-white">Project Baru</strong>.
                </li>
                <li>
                  Klik <strong className="text-white">Buat Kode Acak</strong> di atas, lalu{" "}
                  <strong className="text-white">Salin Kode Apps Script</strong> dan tempel menggantikan isi lama di editor Google.
                </li>
                <li>
                  Klik <strong className="text-white">Deploy → New deployment → Web app</strong>. Setel{" "}
                  <em>Execute as: Me</em> dan <em>Who has access: Anyone (Siapa saja)</em>, lalu izinkan akses Drive.
                </li>
                <li>
                  Salin <strong className="text-white">Web App URL (.../exec)</strong> ke kolom di bawah lalu klik{" "}
                  <strong className="text-white">Simpan &amp; Hubungkan</strong>.
                </li>
              </ol>

              {showScriptCode && (
                <textarea
                  readOnly
                  rows={10}
                  value={buildAppsScriptTemplate(
                    secretInput || (schoolDrive?.hasSecret ? "KODE_RAHASIA_LAMA_ANDA" : "")
                  )}
                  className="w-full rounded-lg bg-[#08101c] border border-line p-3 font-mono text-[11px] text-lime-brand/90 focus:outline-none"
                />
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sd_root_folder" className={labelCls}>
                  Nama Folder Utama di Google Drive Sekolah
                </label>
                <input
                  id="sd_root_folder"
                  type="text"
                  value={rootFolderInput}
                  onChange={(e) => setRootFolderInput(e.target.value)}
                  placeholder="Lentera Guru - SDN Sukomoro 02"
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="sd_secret" className={labelCls}>
                  Kode Rahasia Penghubung{" "}
                  {schoolDrive?.hasSecret ? "(kosongkan jika tidak diganti)" : "(min. 8 karakter)"}
                </label>
                <input
                  id="sd_secret"
                  type="text"
                  value={secretInput}
                  onChange={(e) => setSecretInput(e.target.value)}
                  placeholder={
                    schoolDrive?.hasSecret ? "Tersimpan aman di server" : "Contoh: LG-A1B2C3D4E5F6"
                  }
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5 md:col-span-2">
                <label htmlFor="sd_script_url" className={labelCls}>
                  Web App URL Google Apps Script{" "}
                  {schoolDrive?.maskedScriptUrl ? `(Saat ini: ${schoolDrive.maskedScriptUrl})` : ""}
                </label>
                <input
                  id="sd_script_url"
                  type="url"
                  value={scriptUrlInput}
                  onChange={(e) => setScriptUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={savingSchoolDrive || (isSuperAdmin && !targetSchoolId)}
                  className="h-10 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 shadow-[0_4px_0_#6d9a12] hover:brightness-105 disabled:opacity-50 transition whitespace-nowrap"
                >
                  {savingSchoolDrive ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Simpan &amp; Hubungkan
                </button>

                {schoolDrive?.configured && (
                  <button
                    type="button"
                    disabled={testingSchoolDrive}
                    onClick={() => void handleTestSchoolDrive()}
                    className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 disabled:opacity-50 transition whitespace-nowrap"
                  >
                    {testingSchoolDrive ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    Tes Koneksi
                  </button>
                )}
              </div>

              {schoolDrive?.configured && (
                confirmDisconnect ? (
                  <div className="inline-flex items-center gap-1.5 bg-danger/10 border border-danger/35 rounded-full px-3 py-1">
                    <span className="text-xs text-[#ffb4b4] font-medium">Putuskan Drive sekolah?</span>
                    <button
                      type="button"
                      disabled={disconnectingSchoolDrive}
                      onClick={() => void handleDisconnectSchoolDrive()}
                      className="h-7 px-3 rounded-full bg-danger text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-60 transition"
                    >
                      {disconnectingSchoolDrive && <Loader2 className="w-3 h-3 animate-spin" />}
                      Ya, Putuskan
                    </button>
                    <button
                      type="button"
                      disabled={disconnectingSchoolDrive}
                      onClick={() => setConfirmDisconnect(false)}
                      className="h-7 px-2.5 rounded-full bg-panel-alt border border-line text-xs text-muted hover:text-ink transition"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDisconnect(true)}
                    className="h-9 px-3.5 rounded-full bg-panel-alt border border-danger/40 hover:bg-danger/10 text-xs font-semibold text-danger inline-flex items-center gap-1.5 transition"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                    Putuskan
                  </button>
                )
              )}
            </div>
          </form>
        ) : (
          <div className="rounded-xl bg-panel-alt/50 border border-line p-4 text-sm text-muted">
            {schoolDrive?.configured ? (
              <p>
                Akun sekolah Anda sudah terhubung ke folder{" "}
                <strong className="text-white">{schoolDrive.rootFolderName}</strong>. Setiap kali
                Anda menekan tombol <strong className="text-lime-brand">Simpan ke Drive</strong> di
                menu Modul Ajar, Bank Soal, Kepala Sekolah, atau Refleksi, file akan langsung masuk
                ke folder sekolah yang rapi tanpa perlu login Google.
              </p>
            ) : (
              <p>
                Admin Sekolah belum mengaktifkan Google Drive bersama. Minta Admin Sekolah Anda
                membuka menu <strong className="text-ink">Drive &amp; Pengaturan</strong> untuk
                menghubungkannya 1 kali — atau gunakan Google Drive pribadi Anda di bawah ini.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Drive Files List OR Optional Connect Callout */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
        {!driveConnected ? (
          <div className="py-6 text-center space-y-3">
            <HardDrive className="w-10 h-10 text-sky-brand mx-auto" />
            <h2 className="font-display font-bold text-lg text-white">
              Google Drive Belum Terhubung
            </h2>
            <p className="text-sm text-muted max-w-md mx-auto">
              Karena Anda masuk dengan <strong className="text-ink">Username &amp; Password</strong>,
              Anda tetap bebas memakai generator AI, cetak PDF, dan unduh Word. Klik tombol di
              bawah jika ingin menyimpan dokumen langsung ke Google Drive pribadi.
            </p>
            <button
              type="button"
              onClick={onConnectDrive}
              className="h-11 px-5 rounded-full bg-white hover:bg-[#f1f3f4] text-[#1f1f1f] font-semibold text-sm inline-flex items-center gap-2.5 border border-[#dadce0] transition cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Hubungkan Google Drive</span>
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <HardDrive className="w-5 h-5 text-sky-brand shrink-0" />
                  <h2 className="font-display font-bold text-base sm:text-lg text-white">
                    Dokumen di Folder Perangkat Ajar AI
                  </h2>
                </div>
                <p className="text-sm text-muted">
                  Menampilkan file Google Docs yang disimpan langsung melalui aplikasi ini.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-muted">
                {loadingFiles ? "Memuat..." : `${files.length} file`}
              </span>
            </div>

            {filesError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl bg-danger/10 border border-danger/35 text-xs text-[#ffb4b4]"
              >
                {filesError}
              </div>
            )}

            <div className="overflow-x-auto border-t border-line pt-2">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-semibold text-muted">
                    <th className="py-3 pr-4">Nama Dokumen</th>
                    <th className="py-3 pr-4 whitespace-nowrap">Tanggal Simpan</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {loadingFiles ? (
                    Array.from({ length: 3 }).map((_, idx) => (
                      <tr key={idx}>
                        <td className="py-3.5 pr-4">
                          <div className="h-4 w-56 max-w-full rounded bg-panel-alt animate-pulse" />
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="h-4 w-28 rounded bg-panel-alt animate-pulse" />
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="h-8 w-20 rounded bg-panel-alt animate-pulse inline-block" />
                        </td>
                      </tr>
                    ))
                  ) : files.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-sm text-muted">
                        Belum ada dokumen tersimpan di folder{" "}
                        <strong className="text-ink">Perangkat Ajar AI</strong>. Simpan hasil dari
                        menu <strong className="text-ink">Hasil Dokumen</strong> untuk melihatnya di
                        sini.
                      </td>
                    </tr>
                  ) : (
                    files.map((file) => {
                      const safeUrl = safeHttpsUrl(file.webViewLink);
                      const isConfirming = confirmDeleteId === file.id;
                      const isDeleting = deletingId === file.id;
                      return (
                        <tr key={file.id} className="hover:bg-panel-alt/40 transition-colors">
                          <td className="py-3 pr-4 font-semibold text-white">
                            {safeUrl ? (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-lime-brand transition-colors inline-flex items-center gap-1.5"
                              >
                                <span>{file.name}</span>
                                <ExternalLink className="w-3.5 h-3.5 text-muted shrink-0" />
                              </a>
                            ) : (
                              file.name
                            )}
                          </td>
                          <td className="py-3 pr-4 text-xs text-muted font-mono tabular-nums whitespace-nowrap">
                            {formatDate(file.createdTime)}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {safeUrl && !isConfirming && (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="h-8 px-3 rounded-lg bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-ink inline-flex items-center gap-1 transition"
                                >
                                  Buka
                                </a>
                              )}

                              {isConfirming ? (
                                <div className="inline-flex items-center gap-1.5 bg-danger/10 border border-danger/35 rounded-lg px-2 py-1">
                                  <span className="text-xs text-[#ffb4b4] font-medium mr-1">
                                    Hapus file?
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => void handleConfirmDelete(file)}
                                    className="h-7 px-2.5 rounded bg-danger text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-60 transition"
                                  >
                                    {isDeleting && <Loader2 className="w-3 h-3 animate-spin" />}
                                    Ya, Hapus
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="h-7 px-2 rounded bg-panel-alt border border-line text-xs text-muted hover:text-ink transition"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Hapus ${file.name} dari Google Drive`}
                                  onClick={() => setConfirmDeleteId(file.id)}
                                  className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-danger hover:text-danger text-muted grid place-items-center transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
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
          </>
        )}
      </section>

      {/* AI Engine Relay Priority (no API key inputs) */}
      <form
        onSubmit={handleSaveEngine}
        className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <Cpu className="w-5 h-5 text-lime-brand shrink-0" />
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              Prioritas Estafet Mesin AI (10 Lapis Anti-Limit)
            </h2>
          </div>
          <p className="text-sm text-muted">
            Kunci layanan AI dikelola otomatis dan aman di server. Kesiapan layanan saat ini:{" "}
            <span
              className={
                aiSettings.geminiReady
                  ? "text-lime-brand font-semibold"
                  : "text-danger font-semibold"
              }
            >
              Gemini {aiSettings.geminiReady ? "Siap" : "Belum Aktif"}
            </span>
            <span className="text-muted"> · </span>
            <span className={aiSettings.groqReady ? "text-sky-brand font-semibold" : "text-muted"}>
              Groq Cadangan {aiSettings.groqReady ? "Siap" : "Opsional"}
            </span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex flex-col gap-1.5 flex-1">
            <label htmlFor="drv_engine_mode" className={labelCls}>
              Urutan Prioritas Default {isSuperAdmin ? "" : "(Dikelola SuperAdmin)"}
            </label>
            <select
              id="drv_engine_mode"
              disabled={!isSuperAdmin}
              value={engineMode}
              onChange={(e) => setEngineMode(e.target.value as EngineMode)}
              className={`${inputCls} disabled:opacity-65 disabled:cursor-not-allowed`}
            >
              <option value="auto">Otomatis Estafet (8 Gemini + Groq Cadangan)</option>
              <option value="gemini_fast">Prioritas Gemini Helium + Estafet Cadangan</option>
              <option value="gemini_hydrogen">Prioritas Gemini 4 Hydrogen + Estafet Cadangan</option>
              <option value="gemini_lite">Prioritas Gemini 3.5 / 2.5 Flash-Lite (Hemat Kuota)</option>
              <option value="gemini_25">Prioritas Gemini 2.5 Flash + Estafet Cadangan</option>
              <option value="groq_priority" disabled={!aiSettings.groqReady}>
                Prioritas Groq Llama 3.3 70B {!aiSettings.groqReady ? "(belum aktif)" : ""}
              </option>
            </select>
          </div>

          {isSuperAdmin && (
            <button
              type="submit"
              disabled={savingEngine}
              className="h-11 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center justify-center gap-2 shadow-[0_4px_0_#6d9a12] hover:brightness-105 disabled:opacity-50 transition whitespace-nowrap shrink-0"
            >
              {savingEngine ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Simpan Prioritas
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
