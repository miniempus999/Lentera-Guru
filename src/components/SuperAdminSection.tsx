import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { AllowedUserRecord, AuthProvider, LocalUserRecord, UserRole } from "../types";
import {
  createAllowedUser,
  deleteAllowedUser,
  listAllowedUsers,
  MAX_EMAIL_LENGTH,
  MAX_NAMA_LENGTH,
  normalizeEmail,
  updateAllowedUser,
} from "../utils/allowedUsers";
import {
  BOOTSTRAP_SUPER_ADMIN_EMAILS,
  GOOGLE_AUTH_AUDIENCE_URL,
  isBootstrapSuperAdminEmail,
} from "../utils/googleAuth";
import { deleteLocalUser, listLocalUsers, upsertLocalUser } from "../utils/localAuth";
import { copyTextSafe, safeHttpsUrl } from "../utils/sanitize";

interface SuperAdminSectionProps {
  currentEmail: string;
  currentUsername?: string;
  authProvider: AuthProvider;
  getAuthToken: () => Promise<string | null>;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition";
const labelCls = "text-xs font-semibold text-muted";

export const SuperAdminSection: React.FC<SuperAdminSectionProps> = ({
  currentEmail,
  currentUsername,
  authProvider,
  getAuthToken,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<"email" | "username">(
    authProvider === "google" ? "email" : "username"
  );

  // Google Email allowlist state
  const [emailUsers, setEmailUsers] = useState<AllowedUserRecord[]>([]);
  const [loadingEmails, setLoadingEmails] = useState(authProvider === "google");
  const [emailLoadError, setEmailLoadError] = useState("");
  const [emailSearch, setEmailSearch] = useState("");

  const [emailInput, setEmailInput] = useState("");
  const [emailNamaInput, setEmailNamaInput] = useState("");
  const [emailRoleInput, setEmailRoleInput] = useState<UserRole>("guru");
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
  const [uActive, setUActive] = useState(true);
  const [editingUsername, setEditingUsername] = useState<string | null>(null);
  const [savingLocal, setSavingLocal] = useState(false);
  const [togglingUsername, setTogglingUsername] = useState<string | null>(null);
  const [confirmDeleteUsername, setConfirmDeleteUsername] = useState<string | null>(null);
  const [deletingUsername, setDeletingUsername] = useState<string | null>(null);

  const loadEmails = useCallback(async () => {
    if (authProvider !== "google") {
      setLoadingEmails(false);
      return;
    }
    setLoadingEmails(true);
    setEmailLoadError("");
    try {
      const list = await listAllowedUsers();
      setEmailUsers(list);
    } catch {
      setEmailLoadError("Gagal memuat daftar email Google. Silakan muat ulang halaman.");
    } finally {
      setLoadingEmails(false);
    }
  }, [authProvider]);

  const loadLocals = useCallback(async () => {
    setLoadingLocals(true);
    setLocalLoadError("");
    try {
      const token = await getAuthToken();
      if (!token) {
        setLocalLoadError("Sesi login berakhir. Silakan masuk ulang.");
        return;
      }
      const list = await listLocalUsers(token);
      setLocalUsers(list);
    } catch (err) {
      setLocalLoadError(
        err instanceof Error ? err.message : "Gagal memuat daftar akun username."
      );
    } finally {
      setLoadingLocals(false);
    }
  }, [getAuthToken]);

  useEffect(() => {
    void loadEmails();
    void loadLocals();
  }, [loadEmails, loadLocals]);

  // --- Email handlers ---
  const resetEmailForm = () => {
    setEmailInput("");
    setEmailNamaInput("");
    setEmailRoleInput("guru");
    setEmailActiveInput(true);
    setEditingEmail(null);
  };

  const handleSubmitEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    try {
      const cleanEmail = normalizeEmail(emailInput);
      if (editingEmail) {
        await updateAllowedUser({
          email: editingEmail,
          nama: emailNamaInput,
          role: emailRoleInput,
          active: emailActiveInput,
        });
        onNotify(`Data "${editingEmail}" berhasil diperbarui.`, "success");
      } else {
        await createAllowedUser({
          email: cleanEmail,
          nama: emailNamaInput,
          role: emailRoleInput,
          active: emailActiveInput,
        });
        onNotify(`Email "${cleanEmail}" berhasil didaftarkan.`, "success");
      }
      resetEmailForm();
      await loadEmails();
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Gagal menyimpan data guru.";
      const friendly = raw.startsWith("{")
        ? "Gagal menyimpan data. Pastikan format email benar dan Anda memiliki izin SuperAdmin."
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
        role: record.role,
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
    setUActive(true);
    setEditingUsername(null);
  };

  const handleSubmitLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLocal(true);
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Sesi login berakhir. Silakan masuk ulang.");
      const msg = await upsertLocalUser(token, {
        username: editingUsername || uUsername.trim(),
        nama: uNama.trim(),
        password: uPassword,
        role: uRole,
        active: uActive,
      });
      onNotify(msg, "success");
      resetLocalForm();
      await loadLocals();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan akun username.", "error");
    } finally {
      setSavingLocal(false);
    }
  };

  const handleToggleLocalActive = async (record: LocalUserRecord) => {
    setTogglingUsername(record.username);
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Sesi login berakhir.");
      await upsertLocalUser(token, {
        username: record.username,
        nama: record.nama,
        password: "",
        role: record.role,
        active: !record.active,
      });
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
      onNotify(err instanceof Error ? err.message : "Gagal mengubah status akun.", "error");
    } finally {
      setTogglingUsername(null);
    }
  };

  const handleConfirmDeleteLocal = async (username: string) => {
    setDeletingUsername(username);
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Sesi login berakhir.");
      const msg = await deleteLocalUser(token, username);
      setLocalUsers((prev) => prev.filter((u) => u.username !== username));
      setConfirmDeleteUsername(null);
      if (editingUsername === username) resetLocalForm();
      onNotify(msg, "info");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menghapus akun.", "error");
    } finally {
      setDeletingUsername(null);
    }
  };

  const filteredEmails = useMemo(() => {
    const q = emailSearch.trim().toLowerCase();
    if (!q) return emailUsers;
    return emailUsers.filter(
      (u) => u.email.toLowerCase().includes(q) || u.nama.toLowerCase().includes(q)
    );
  }, [emailUsers, emailSearch]);

  const filteredLocals = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    if (!q) return localUsers;
    return localUsers.filter(
      (u) => u.username.toLowerCase().includes(q) || u.nama.toLowerCase().includes(q)
    );
  }, [localUsers, localSearch]);

  const stats = useMemo(() => {
    const missingBootstrap = BOOTSTRAP_SUPER_ADMIN_EMAILS.filter(
      (adminEmail) => !emailUsers.some((u) => normalizeEmail(u.email) === adminEmail)
    ).length;
    const totalEmails = emailUsers.length + missingBootstrap;
    const totalLocals = localUsers.length;
    const active =
      emailUsers.filter((u) => u.active).length +
      missingBootstrap +
      localUsers.filter((u) => u.active).length;
    const inactive =
      emailUsers.filter((u) => !u.active).length + localUsers.filter((u) => !u.active).length;
    return { totalEmails, totalLocals, active, inactive };
  }, [emailUsers, localUsers]);

  const isPrimaryOwner = (email: string) => isBootstrapSuperAdminEmail(email);

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-brand">
            Kontrol Akses Sekolah
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-1.5">
            Panel <span className="text-lime-brand">SuperAdmin</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            void loadEmails();
            void loadLocals();
          }}
          disabled={loadingEmails || loadingLocals}
          className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-2 transition"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loadingEmails || loadingLocals ? "animate-spin" : ""}`}
          />
          Muat Ulang
        </button>
      </div>

      {/* Compact Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted font-medium">Email Google</div>
          <div className="font-display font-extrabold text-2xl text-white mt-1 tabular-nums">
            {stats.totalEmails}
          </div>
        </div>
        <div className="bg-panel border border-line rounded-2xl p-4">
          <div className="text-xs text-muted font-medium">Akun Username</div>
          <div className="font-display font-extrabold text-2xl text-sky-brand mt-1 tabular-nums">
            {stats.totalLocals}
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

      {/* Tabs: Email Google vs Username & Password */}
      <div className="inline-flex p-1 rounded-2xl bg-panel border border-line gap-1">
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
      </div>

      {/* TAB 1: GOOGLE EMAIL ALLOWLIST */}
      {activeTab === "email" && (
        <>
          {authProvider !== "google" ? (
            <div className="bg-panel border border-amber-brand/40 rounded-2xl p-6 text-sm text-muted leading-relaxed">
              Untuk menambah atau mengelola daftar <strong className="text-white">Email Google</strong>,
              silakan masuk menggunakan akun <strong className="text-white">Google SuperAdmin</strong>{" "}
              (<span className="font-mono text-ink">{BOOTSTRAP_SUPER_ADMIN_EMAILS.join(" / ")}</span>).
              Saat login dengan Username &amp; Password, Anda tetap dapat mengelola penuh tab{" "}
              <strong className="text-lime-brand">Username &amp; Password</strong>.
            </div>
          ) : (
            <>
              {/* Direct shortcut to Google Cloud OAuth Audience / Test users */}
              <div className="bg-sky-brand/10 border border-sky-brand/35 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <ExternalLink className="w-4 h-4 text-sky-brand shrink-0" />
                    <span>Pintasan Izin Google Cloud (Test Users)</span>
                  </div>
                  <p className="text-xs text-ink/90 leading-relaxed max-w-2xl">
                    Jika proyek Google masih mode <strong className="text-white">Testing</strong>,
                    daftarkan juga email guru di halaman <strong className="text-white">Test users</strong>{" "}
                    Google Cloud agar tidak terkena <span className="font-mono">Error 403</span>.
                    Cukup klik <strong className="text-white">Publish app</strong> sekali di halaman
                    tersebut agar selanjutnya Anda tidak perlu mendaftarkan dua kali.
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
                    className="h-9 px-3.5 rounded-full bg-panel border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Salin Semua Email
                  </button>
                  {safeHttpsUrl(GOOGLE_AUTH_AUDIENCE_URL) && (
                    <a
                      href={safeHttpsUrl(GOOGLE_AUTH_AUDIENCE_URL)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-4 rounded-full bg-sky-brand text-[#061826] font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka Test Users Google
                    </a>
                  )}
                </div>
              </div>

              <form
                onSubmit={handleSubmitEmail}
                className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-1">
                    <UserPlus className="w-5 h-5 text-lime-brand shrink-0" />
                    <h2 className="font-display font-bold text-base sm:text-lg text-white">
                      {editingEmail ? "Edit Akses Email Google" : "Daftarkan Email Google Guru"}
                    </h2>
                  </div>
                  <p className="text-sm text-muted">
                    Gunakan alamat Gmail / belajar.id aktif milik guru. Guru masuk praktis lewat
                    tombol <strong className="text-ink">Sign in with Google</strong> dan Google Drive
                    langsung terhubung otomatis.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
                  <div className="flex flex-col gap-1.5 lg:col-span-4">
                    <label htmlFor="sa_email" className={labelCls}>
                      Email Google Guru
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

                  <div className="flex flex-col gap-1.5 lg:col-span-4">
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

                  <div className="flex flex-col gap-1.5 lg:col-span-2">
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
                      <option value="superadmin">SuperAdmin</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 lg:col-span-2">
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

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={savingEmail}
                    className="h-10 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 shadow-[0_4px_0_#6d9a12] hover:brightness-105 disabled:opacity-50 transition"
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
                      className="h-10 px-4 rounded-full bg-panel-alt border border-line text-xs font-semibold text-muted hover:text-ink transition"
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
                      Daftar Email Google yang Diizinkan
                    </h2>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={emailSearch}
                      onChange={(e) => setEmailSearch(e.target.value)}
                      placeholder="Cari nama atau email..."
                      className="w-full h-9 pl-9 pr-3 rounded-full bg-panel-alt border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand transition"
                    />
                  </div>
                </div>

                <div className="px-3.5 py-2.5 rounded-xl bg-amber-brand/10 border border-amber-brand/30 text-xs text-[#ffd2b0] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-white">SuperAdmin Utama:</strong>{" "}
                    <span className="font-mono">{BOOTSTRAP_SUPER_ADMIN_EMAILS.join(" · ")}</span>{" "}
                    (selalu aktif &amp; terlindungi)
                  </span>
                  {isBootstrapSuperAdminEmail(currentEmail) && (
                    <span className="text-lime-brand font-semibold">Sedang digunakan</span>
                  )}
                </div>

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
                        <th className="py-3 pr-4">Nama Guru</th>
                        <th className="py-3 pr-4">Email Google</th>
                        <th className="py-3 pr-4">Peran</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {loadingEmails ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-xs text-muted">
                            Memuat daftar email Google...
                          </td>
                        </tr>
                      ) : filteredEmails.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-sm text-muted">
                            {emailSearch.trim()
                              ? "Tidak ada email yang cocok dengan pencarian."
                              : "Belum ada email guru tambahan. Gunakan formulir di atas untuk mendaftarkan."}
                          </td>
                        </tr>
                      ) : (
                        filteredEmails.map((record) => {
                          const locked = isPrimaryOwner(record.email);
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
                                    title="Salin email"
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
                              <td className="py-3 pr-4">
                                <span
                                  className={`text-xs font-semibold ${
                                    record.role === "superadmin"
                                      ? "text-amber-brand"
                                      : "text-sky-brand"
                                  }`}
                                >
                                  {record.role === "superadmin" ? "SuperAdmin" : "Guru"}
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
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingEmail(record.email);
                                      setEmailInput(record.email);
                                      setEmailNamaInput(record.nama);
                                      setEmailRoleInput(record.role);
                                      setEmailActiveInput(record.active);
                                    }}
                                    aria-label={`Edit ${record.email}`}
                                    className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-lime-brand hover:text-lime-brand text-muted grid place-items-center transition"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>

                                  {!locked && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={isToggling}
                                        onClick={() => void handleToggleEmailActive(record)}
                                        title={record.active ? "Nonaktifkan" : "Aktifkan"}
                                        aria-label={
                                          record.active
                                            ? `Nonaktifkan ${record.email}`
                                            : `Aktifkan ${record.email}`
                                        }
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
                                          <span className="text-xs text-[#ffb4b4] font-medium">
                                            Hapus?
                                          </span>
                                          <button
                                            type="button"
                                            disabled={isDeleting}
                                            onClick={() => void handleConfirmDeleteEmail(record.email)}
                                            className="h-7 px-2.5 rounded bg-danger text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-60 transition"
                                          >
                                            {isDeleting && (
                                              <Loader2 className="w-3 h-3 animate-spin" />
                                            )}
                                            Ya
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isDeleting}
                                            onClick={() => setConfirmDeleteEmail(null)}
                                            className="h-7 px-2 rounded bg-panel-alt border border-line text-xs text-muted hover:text-ink transition"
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
                  {editingUsername ? `Edit Akun "${editingUsername}"` : "Buat Akun Username & Password"}
                </h2>
              </div>
              <p className="text-sm text-muted">
                Tidak perlu email aktif. Password disimpan terenkripsi aman di server. Jika guru
                ingin menyimpan file ke Google Drive, mereka tinggal menghubungkan akun Google kapan
                saja di menu <strong className="text-ink">Drive &amp; Pengaturan</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
              <div className="flex flex-col gap-1.5 lg:col-span-3">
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

              <div className="flex flex-col gap-1.5 lg:col-span-3">
                <label htmlFor="lu_pass" className={labelCls}>
                  {editingUsername ? "Password Baru (Opsional)" : "Password"}
                </label>
                <input
                  id="lu_pass"
                  type="password"
                  required={!editingUsername}
                  value={uPassword}
                  onChange={(e) => setUPassword(e.target.value)}
                  placeholder={editingUsername ? "Kosongkan jika tetap" : "Minimal 6 karakter"}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-col gap-1.5 lg:col-span-3">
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

              <div className="flex flex-col gap-1.5 lg:col-span-1">
                <label htmlFor="lu_role" className={labelCls}>
                  Peran
                </label>
                <select
                  id="lu_role"
                  value={uRole}
                  onChange={(e) => setURole(e.target.value as UserRole)}
                  className="w-full h-11 px-2.5 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-lime-brand transition"
                >
                  <option value="guru">Guru</option>
                  <option value="superadmin">Admin</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5 lg:col-span-2">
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

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={savingLocal}
                className="h-10 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 shadow-[0_4px_0_#6d9a12] hover:brightness-105 disabled:opacity-50 transition"
              >
                {savingLocal ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                {editingUsername ? "Simpan Perubahan" : "Buat Akun Guru"}
              </button>

              {editingUsername && (
                <button
                  type="button"
                  onClick={resetLocalForm}
                  className="h-10 px-4 rounded-full bg-panel-alt border border-line text-xs font-semibold text-muted hover:text-ink transition"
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
                  Daftar Akun Username &amp; Password
                </h2>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Cari nama atau username..."
                  className="w-full h-9 pl-9 pr-3 rounded-full bg-panel-alt border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand transition"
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
                    <th className="py-3 pr-4">Nama Guru</th>
                    <th className="py-3 pr-4">Username</th>
                    <th className="py-3 pr-4">Peran</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {loadingLocals ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-xs text-muted">
                        Memuat daftar akun username...
                      </td>
                    </tr>
                  ) : filteredLocals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-muted">
                        {localSearch.trim()
                          ? "Tidak ada username yang cocok dengan pencarian."
                          : "Belum ada akun username. Buat akun guru pertama menggunakan formulir di atas."}
                      </td>
                    </tr>
                  ) : (
                    filteredLocals.map((record) => {
                      const isSelf =
                        authProvider === "local" && currentUsername === record.username;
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
                          <td className="py-3 pr-4">
                            <span
                              className={`text-xs font-semibold ${
                                record.role === "superadmin" ? "text-amber-brand" : "text-sky-brand"
                              }`}
                            >
                              {record.role === "superadmin" ? "SuperAdmin" : "Guru"}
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
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUsername(record.username);
                                  setUUsername(record.username);
                                  setUNama(record.nama);
                                  setUPassword("");
                                  setURole(record.role);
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
                                    aria-label={
                                      record.active
                                        ? `Nonaktifkan ${record.username}`
                                        : `Aktifkan ${record.username}`
                                    }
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
                                      <span className="text-xs text-[#ffb4b4] font-medium">
                                        Hapus?
                                      </span>
                                      <button
                                        type="button"
                                        disabled={isDeleting}
                                        onClick={() =>
                                          void handleConfirmDeleteLocal(record.username)
                                        }
                                        className="h-7 px-2.5 rounded bg-danger text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-60 transition"
                                      >
                                        {isDeleting && (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        )}
                                        Ya
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isDeleting}
                                        onClick={() => setConfirmDeleteUsername(null)}
                                        className="h-7 px-2 rounded bg-panel-alt border border-line text-xs text-muted hover:text-ink transition"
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
    </div>
  );
};
