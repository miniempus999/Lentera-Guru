import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { sdFaseOf } from "../constants";
import { StudentRecord, ToastMessage } from "../types";
import { copyTextSafe } from "../utils/sanitize";
import {
  bulkUpsertStudents,
  deleteStudent,
  exportStagedCredentials,
  downloadStudentTemplateXlsx,
  generateStudentPassword,
  generateStudentUsername,
  listStudents,
  parseStudentSpreadsheetFile,
  StagedStudentRow,
  upsertStudent,
} from "../utils/students";

interface SoalStudentsSectionProps {
  defaultKelas: number;
  getAuthToken: () => Promise<string | null>;
  onPrintCards: (students: StudentRecord[]) => void;
  onNotify: (text: string, type?: ToastMessage["type"]) => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand focus:ring-2 focus:ring-sky-brand/20 transition";
const labelCls = "block text-xs font-semibold text-muted mb-1.5";

export const SoalStudentsSection: React.FC<SoalStudentsSectionProps> = ({
  defaultKelas,
  getAuthToken,
  onPrintCards,
  onNotify,
}) => {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [parsingFile, setParsingFile] = useState(false);
  const [savingStaged, setSavingStaged] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Staged Excel/CSV upload review state
  const [stagedRows, setStagedRows] = useState<StagedStudentRow[]>([]);
  const [stagedFileName, setStagedFileName] = useState("");
  const [showStagedPasswords, setShowStagedPasswords] = useState(false);

  // Manual form state
  const [editingUsername, setEditingUsername] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [nisn, setNisn] = useState("");
  const [kelas, setKelas] = useState<number>(defaultKelas || 4);
  const [rombel, setRombel] = useState("");
  const [jk, setJk] = useState<"L" | "P" | "">("L");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Filter & UI state
  const [search, setSearch] = useState("");
  const [filterKelas, setFilterKelas] = useState<string>("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [copiedUser, setCopiedUser] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const list = await listStudents(token);
      setStudents(list);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal memuat daftar siswa.", "error");
    } finally {
      setLoading(false);
    }
  }, [getAuthToken, onNotify]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const resetForm = () => {
    setEditingUsername(null);
    setNama("");
    setNisn("");
    setKelas(defaultKelas || 4);
    setRombel("");
    setJk("L");
    setUsername("");
    setPassword("");
    setActive(true);
    setShowPassword(false);
  };

  const handleStartEdit = (s: StudentRecord) => {
    setEditingUsername(s.username);
    setNama(s.nama);
    setNisn(s.nisn);
    setKelas(s.kelas);
    setRombel(s.rombel);
    setJk(s.jk || "");
    setUsername(s.username);
    setPassword("");
    setActive(s.active);
    setShowPassword(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAutoManualCredentials = () => {
    const taken = new Set(students.map((s) => s.username));
    if (!editingUsername) {
      setUsername(generateStudentUsername(nama, kelas, nisn, taken));
    }
    setPassword(generateStudentPassword(8));
    setShowPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNama = nama.trim();
    const cleanUser = username.trim().toLowerCase();
    const cleanNisn = nisn.replace(/\D/g, "");

    if (cleanNama.length < 2) {
      onNotify("Isi nama lengkap siswa terlebih dahulu.", "error");
      return;
    }
    if (!/^[a-z0-9._-]{3,40}$/.test(cleanUser)) {
      onNotify(
        "Username minimal 3 karakter (hanya huruf kecil, angka, titik, strip, atau garis bawah).",
        "error"
      );
      return;
    }
    if (!editingUsername && password.length < 6) {
      onNotify("Password akun siswa baru minimal 6 karakter.", "error");
      return;
    }
    if (password.length > 0 && password.length < 6) {
      onNotify("Password baru siswa minimal 6 karakter.", "error");
      return;
    }

    setSaving(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const res = await upsertStudent(token, {
        username: cleanUser,
        nama: cleanNama,
        nisn: cleanNisn,
        kelas,
        rombel: rombel.trim().toUpperCase(),
        jk,
        password,
        active,
      });
      onNotify(res.message, "success");
      resetForm();
      await loadList();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan akun siswa.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadSpreadsheet = async (file: File) => {
    setParsingFile(true);
    try {
      const rows = await parseStudentSpreadsheetFile(file, defaultKelas || 4);
      setStagedRows(rows);
      setStagedFileName(file.name);
      setShowStagedPasswords(false);
      onNotify(
        `${rows.length} siswa terbaca dari "${file.name}". Atur username & password atau tekan Generate Semua Otomatis.`,
        "info"
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal membaca file Excel/CSV.", "error");
    } finally {
      setParsingFile(false);
    }
  };

  const handleUpdateStagedRow = (rowId: string, patch: Partial<StagedStudentRow>) => {
    setStagedRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  };

  const handleRemoveStagedRow = (rowId: string) => {
    setStagedRows((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const handleGenerateOneStaged = (rowId: string) => {
    setStagedRows((prev) => {
      const taken = new Set(students.map((s) => s.username));
      for (const r of prev) {
        if (r.rowId !== rowId && r.username) taken.add(r.username);
      }
      return prev.map((r) => {
        if (r.rowId !== rowId) return r;
        return {
          ...r,
          username: generateStudentUsername(r.nama, r.kelas, r.nisn, taken),
          password: generateStudentPassword(8),
        };
      });
    });
  };

  const handleGenerateAllStaged = () => {
    const taken = new Set(students.map((s) => s.username));
    setStagedRows((prev) =>
      prev.map((r) => {
        const nextUser =
          r.username && /^[a-z0-9._-]{3,40}$/.test(r.username) && !taken.has(r.username)
            ? r.username
            : generateStudentUsername(r.nama, r.kelas, r.nisn, taken);
        taken.add(nextUser);
        const nextPass = r.password.length >= 6 ? r.password : generateStudentPassword(8);
        return { ...r, username: nextUser, password: nextPass };
      })
    );
    setShowStagedPasswords(true);
    onNotify("Username & password otomatis dibuat untuk semua siswa.", "success");
  };

  const stagedValidation = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of stagedRows) {
      const u = r.username.trim().toLowerCase();
      if (u) counts.set(u, (counts.get(u) || 0) + 1);
    }
    const validIds = new Set<string>();
    const dupUsers = new Set<string>();
    for (const [u, c] of counts) {
      if (c > 1) dupUsers.add(u);
    }
    for (const r of stagedRows) {
      const u = r.username.trim().toLowerCase();
      const userOk = /^[a-z0-9._-]{3,40}$/.test(u) && !dupUsers.has(u);
      const passOk = r.password.trim().length >= 6;
      if (r.nama.trim().length >= 2 && userOk && passOk) {
        validIds.add(r.rowId);
      }
    }
    return { validIds, dupUsers };
  }, [stagedRows]);

  const handleSaveStaged = async () => {
    const readyRows = stagedRows.filter((r) => stagedValidation.validIds.has(r.rowId));
    if (readyRows.length === 0) {
      onNotify(
        "Belum ada baris siap disimpan. Pastikan username (min 3 karakter, tidak duplikat) dan password (min 6 karakter) sudah terisi.",
        "error"
      );
      return;
    }

    setSavingStaged(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const res = await bulkUpsertStudents(
        token,
        readyRows.map((r) => ({
          username: r.username.trim().toLowerCase(),
          nama: r.nama.trim(),
          nisn: r.nisn.replace(/\D/g, ""),
          kelas: r.kelas,
          rombel: r.rombel.trim().toUpperCase(),
          jk: r.jk,
          password: r.password.trim(),
        }))
      );
      onNotify(
        `${res.message} Simpan/catat password karena di server disimpan terenkripsi.`,
        "success"
      );
      const remaining = stagedRows.filter((r) => !stagedValidation.validIds.has(r.rowId));
      setStagedRows(remaining);
      if (remaining.length === 0) setStagedFileName("");
      await loadList();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan daftar siswa.", "error");
    } finally {
      setSavingStaged(false);
    }
  };

  const handleDelete = async (targetUsername: string) => {
    try {
      const token = await getAuthToken();
      if (!token) {
        onNotify("Sesi login berakhir. Silakan masuk kembali.", "error");
        return;
      }
      const msg = await deleteStudent(token, targetUsername);
      onNotify(msg, "info");
      setConfirmDelete(null);
      if (editingUsername === targetUsername) resetForm();
      await loadList();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menghapus akun siswa.", "error");
    }
  };

  const handleCopyUsername = async (u: string) => {
    const ok = await copyTextSafe(u);
    if (ok) {
      setCopiedUser(u);
      window.setTimeout(() => setCopiedUser((prev) => (prev === u ? null : prev)), 1800);
      onNotify(`Username "${u}" disalin.`, "success");
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (filterKelas !== "all" && String(s.kelas) !== filterKelas) return false;
      if (!q) return true;
      return (
        s.nama.toLowerCase().includes(q) ||
        s.nisn.toLowerCase().includes(q) ||
        s.username.toLowerCase().includes(q) ||
        s.rombel.toLowerCase().includes(q)
      );
    });
  }, [students, search, filterKelas]);

  const activeCount = useMemo(() => students.filter((s) => s.active).length, [students]);

  return (
    <div className="space-y-6 animate-rise max-w-[1120px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-sky-brand">
            Bank Soal &amp; CBT
          </p>
          <h1 className="font-lentera font-extrabold text-2xl sm:text-3xl text-white mt-1">
            Akun &amp; Identitas Siswa
          </h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Upload data siswa Excel (.xls / .xlsx / .csv) berisi Nama, NISN, dan Kelas, lalu buat
            username &amp; password manual atau otomatis sebelum disimpan.
          </p>
        </div>

        <button
          type="button"
          disabled={filtered.length === 0}
          onClick={() => onPrintCards(filtered)}
          className="h-10 px-4 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-40 transition whitespace-nowrap"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak Kartu Login ({filtered.length})</span>
        </button>
      </div>

      {/* Upload Excel Card + Form Manual */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-panel border border-line rounded-3xl p-5 sm:p-7 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-sky-brand" />
            <h2 className="font-lentera font-bold text-lg text-white">
              {editingUsername ? `Ubah Data Siswa (@${editingUsername})` : "Tambah Siswa / Upload Excel (.xls / .xlsx)"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {editingUsername && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-muted hover:text-ink px-2"
              >
                Batal Edit
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void handleUploadSpreadsheet(file).finally(() => {
                  if (fileInputRef.current) fileInputRef.current.value = "";
                });
              }}
            />
            <button
              type="button"
              onClick={downloadStudentTemplateXlsx}
              className="h-9 px-3.5 rounded-full bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5 text-sky-brand" />
              <span>Template Excel</span>
            </button>
            <button
              type="button"
              disabled={parsingFile}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-4 rounded-full bg-sky-brand/15 border border-sky-brand/50 hover:bg-sky-brand/25 text-xs font-bold text-sky-brand inline-flex items-center gap-1.5 transition disabled:opacity-50"
            >
              {parsingFile ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>Upload Data Siswa (.xls/.xlsx)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="stu-nama" className={labelCls}>
              Nama Lengkap Siswa *
            </label>
            <input
              id="stu-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Ahmad Fadil Pratama"
              className={inputCls}
              required
            />
          </div>

          <div>
            <label htmlFor="stu-nisn" className={labelCls}>
              NISN <span className="font-normal text-muted/75">(opsional)</span>
            </label>
            <input
              id="stu-nisn"
              type="text"
              inputMode="numeric"
              value={nisn}
              onChange={(e) => setNisn(e.target.value.replace(/\D/g, "").slice(0, 20))}
              placeholder="0148291001"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="stu-jk" className={labelCls}>
              Jenis Kelamin (L/P)
            </label>
            <select
              id="stu-jk"
              value={jk}
              onChange={(e) => setJk(e.target.value as "L" | "P" | "")}
              className={inputCls}
            >
              <option value="L">Laki-laki (L)</option>
              <option value="P">Perempuan (P)</option>
              <option value="">Tidak ditentukan</option>
            </select>
          </div>

          <div>
            <label htmlFor="stu-kelas" className={labelCls}>
              Kelas SD * <span className="font-normal text-sky-brand">(Fase {sdFaseOf(kelas)})</span>
            </label>
            <select
              id="stu-kelas"
              value={kelas}
              onChange={(e) => setKelas(Number(e.target.value))}
              className={inputCls}
            >
              {[1, 2, 3, 4, 5, 6].map((k) => (
                <option key={k} value={k}>
                  Kelas {k} SD (Fase {sdFaseOf(k)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="stu-rombel" className={labelCls}>
              Rombel <span className="font-normal text-muted/75">(A/B)</span>
            </label>
            <input
              id="stu-rombel"
              type="text"
              value={rombel}
              onChange={(e) => setRombel(e.target.value.toUpperCase().slice(0, 10))}
              placeholder="A"
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="stu-user" className="text-xs font-semibold text-muted">
                Username Login *
              </label>
              <button
                type="button"
                onClick={handleAutoManualCredentials}
                className="text-[11px] font-semibold text-sky-brand hover:underline inline-flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>{editingUsername ? "Buat Password Acak" : "Generate Otomatis"}</span>
              </button>
            </div>
            <input
              id="stu-user"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))}
              disabled={Boolean(editingUsername)}
              placeholder="contoh: ahmad.001"
              className={`${inputCls} font-mono ${editingUsername ? "opacity-60 cursor-not-allowed" : ""}`}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="stu-pass" className={labelCls}>
              {editingUsername
                ? "Password Baru (kosongkan jika tidak diganti)"
                : "Password Login Siswa * (min. 6 karakter)"}
            </label>
            <div className="relative">
              <input
                id="stu-pass"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  editingUsername
                    ? "Isi hanya bila ingin mereset password siswa"
                    : "Masukkan password minimal 6 karakter"
                }
                className={`${inputCls} pr-11`}
                required={!editingUsername}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="sm:col-span-2 flex items-end">
            <label className="h-11 px-4 w-full rounded-xl bg-panel-alt border border-line flex items-center gap-2.5 text-sm text-ink cursor-pointer select-none">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="w-4 h-4 accent-[#5cc2f2]"
              />
              <span>Akun aktif (boleh mengikuti ujian CBT)</span>
            </label>
          </div>
        </div>

        <div className="pt-1 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="h-11 px-6 rounded-full bg-sky-brand text-obsidian font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-60 transition"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span>{editingUsername ? "Simpan Perubahan" : "Simpan Akun Siswa"}</span>
          </button>
          <p className="text-xs text-muted">
            Setelah disimpan, password dienkripsi di server dan tidak dapat dibaca kembali.
          </p>
        </div>
      </form>

      {/* Staging Review Table After Excel Upload */}
      {stagedRows.length > 0 && (
        <section className="bg-panel border-2 border-sky-brand/50 rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-line">
            <div className="flex items-start gap-2.5">
              <FileSpreadsheet className="w-5 h-5 text-sky-brand mt-0.5 shrink-0" />
              <div>
                <h2 className="font-lentera font-bold text-lg text-white">
                  Atur Username &amp; Password ({stagedRows.length} siswa)
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Dari file <strong className="text-ink">{stagedFileName}</strong>. Isi manual per
                  baris atau tekan <strong className="text-sky-brand">Generate Semua Otomatis</strong>,
                  lalu simpan.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateAllStaged}
                className="h-9 px-4 rounded-full bg-sky-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate Semua Otomatis</span>
              </button>
              <button
                type="button"
                onClick={() => setShowStagedPasswords((p) => !p)}
                className="h-9 px-3 rounded-full bg-panel-alt border border-line text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition"
              >
                {showStagedPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showStagedPasswords ? "Sembunyikan" : "Lihat Password"}</span>
              </button>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={stagedValidation.validIds.size === 0}
                  onClick={() => {
                    exportStagedCredentials(stagedRows, "xls");
                    onNotify("Daftar login siswa diunduh dalam format Excel (.xls).", "success");
                  }}
                  title="Unduh daftar login ke Excel (.xls)"
                  className="h-9 px-3 rounded-full bg-panel-alt border border-line hover:border-emerald-400 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1 disabled:opacity-40 transition whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>XLS</span>
                </button>
                <button
                  type="button"
                  disabled={stagedValidation.validIds.size === 0}
                  onClick={() => exportStagedCredentials(stagedRows, "pdf")}
                  title="Cetak / simpan daftar login sebagai PDF rapi"
                  className="h-9 px-3 rounded-full bg-panel-alt border border-line hover:border-rose-400 text-xs font-semibold text-rose-300 inline-flex items-center gap-1 disabled:opacity-40 transition whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  disabled={stagedValidation.validIds.size === 0}
                  onClick={() => {
                    exportStagedCredentials(stagedRows, "word");
                    onNotify("Daftar login siswa diunduh dalam format Word (.doc).", "success");
                  }}
                  title="Unduh daftar login ke Microsoft Word (.doc)"
                  className="h-9 px-3 rounded-full bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-sky-brand inline-flex items-center gap-1 disabled:opacity-40 transition whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Word</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStagedRows([]);
                  setStagedFileName("");
                }}
                aria-label="Tutup daftar upload"
                className="h-9 w-9 rounded-full bg-panel-alt border border-line hover:border-danger/60 text-muted hover:text-danger grid place-items-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="py-2.5 pr-2 font-semibold w-10">No</th>
                  <th className="py-2.5 px-2 font-semibold">Nama Lengkap</th>
                  <th className="py-2.5 px-2 font-semibold">NISN</th>
                  <th className="py-2.5 px-2 font-semibold">Kelas</th>
                  <th className="py-2.5 px-2 font-semibold w-48">Username *</th>
                  <th className="py-2.5 px-2 font-semibold w-44">Password * (min 6)</th>
                  <th className="py-2.5 pl-2 font-semibold text-right w-32">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {stagedRows.map((row, idx) => {
                  const cleanU = row.username.trim().toLowerCase();
                  const isDup = Boolean(cleanU && stagedValidation.dupUsers.has(cleanU));
                  const userOk = /^[a-z0-9._-]{3,40}$/.test(cleanU) && !isDup;
                  const passOk = row.password.trim().length >= 6;
                  return (
                    <tr key={row.rowId} className="hover:bg-panel-alt/40 transition-colors">
                      <td className="py-2.5 pr-2 font-mono text-muted">{idx + 1}</td>
                      <td className="py-2.5 px-2">
                        <div className="font-semibold text-white">{row.nama}</div>
                        {row.jk && (
                          <div className="text-[10px] text-muted">
                            {row.jk === "L" ? "Laki-laki" : "Perempuan"}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 font-mono tabular-nums text-ink">
                        {row.nisn || "-"}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap text-ink">
                        Kelas {row.kelas}
                        {row.rombel ? `-${row.rombel}` : ""}
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="text"
                          value={row.username}
                          onChange={(e) =>
                            handleUpdateStagedRow(row.rowId, {
                              username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""),
                            })
                          }
                          placeholder="contoh: ahmad.001"
                          className={`w-full h-9 px-2.5 rounded-lg bg-panel-alt border font-mono text-xs text-ink focus:outline-none ${
                            row.username && !userOk
                              ? "border-danger"
                              : userOk
                                ? "border-lime-brand/50"
                                : "border-line focus:border-sky-brand"
                          }`}
                        />
                        {isDup && (
                          <span className="text-[10px] text-danger mt-0.5 block">
                            Username duplikat
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type={showStagedPasswords ? "text" : "password"}
                          value={row.password}
                          onChange={(e) =>
                            handleUpdateStagedRow(row.rowId, {
                              password: e.target.value,
                            })
                          }
                          placeholder="min. 6 karakter"
                          className={`w-full h-9 px-2.5 rounded-lg bg-panel-alt border font-mono text-xs text-ink focus:outline-none ${
                            row.password && !passOk
                              ? "border-danger"
                              : passOk
                                ? "border-lime-brand/50"
                                : "border-line focus:border-sky-brand"
                          }`}
                        />
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleGenerateOneStaged(row.rowId)}
                            title="Generate otomatis username & password"
                            className="h-8 px-2.5 rounded-lg bg-sky-brand/15 border border-sky-brand/40 text-sky-brand font-bold text-[11px] inline-flex items-center gap-1 hover:bg-sky-brand/25 transition"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Auto</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveStagedRow(row.rowId)}
                            aria-label={`Hapus baris ${row.nama}`}
                            className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-danger/60 text-muted hover:text-danger grid place-items-center transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
            <p className="text-xs text-muted">
              Siap disimpan:{" "}
              <strong className="text-lime-brand">
                {stagedValidation.validIds.size}/{stagedRows.length}
              </strong>{" "}
              siswa. Disarankan klik <strong className="text-ink">Unduh Daftar Login</strong> sebelum
              menyimpan agar wali kelas punya arsip password.
            </p>
            <button
              type="button"
              disabled={savingStaged || stagedValidation.validIds.size === 0}
              onClick={() => void handleSaveStaged()}
              className="h-10 px-6 rounded-full bg-lime-brand text-obsidian font-extrabold text-xs inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-50 transition"
            >
              {savingStaged ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Simpan {stagedValidation.validIds.size} Akun ke Daftar Siswa</span>
            </button>
          </div>
        </section>
      )}

      {/* Daftar Akun Siswa Tersimpan */}
      <section className="bg-panel border border-line rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-sky-brand" />
            <div>
              <h2 className="font-lentera font-bold text-lg text-white">Daftar Akun Siswa</h2>
              <p className="text-xs text-muted">
                Total {students.length} siswa · {activeCount} aktif
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NISN, username..."
                className="h-10 pl-9 pr-3.5 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand w-56 sm:w-64"
              />
            </div>

            <select
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              aria-label="Filter kelas"
              className="h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-sky-brand"
            >
              <option value="all">Semua Kelas</option>
              {[1, 2, 3, 4, 5, 6].map((k) => (
                <option key={k} value={String(k)}>
                  Kelas {k}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-12 grid place-items-center text-muted text-sm gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-sky-brand" />
            <span>Memuat daftar akun siswa...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-line rounded-2xl px-4">
            <p className="text-sm font-semibold text-ink">
              {students.length === 0
                ? "Belum ada akun siswa yang dibuat."
                : "Tidak ada siswa yang sesuai pencarian."}
            </p>
            <p className="text-xs text-muted mt-1">
              {students.length === 0
                ? "Isi formulir di atas atau upload data siswa Excel (.xls / .xlsx)."
                : "Coba ubah kata kunci pencarian atau filter kelas."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="py-3 pr-3 font-semibold">NISN</th>
                  <th className="py-3 px-3 font-semibold">Nama Lengkap</th>
                  <th className="py-3 px-3 font-semibold">Kelas</th>
                  <th className="py-3 px-3 font-semibold">L/P</th>
                  <th className="py-3 px-3 font-semibold">Username</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 pl-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {filtered.map((s) => (
                  <tr key={s.username} className="hover:bg-panel-alt/50 transition-colors">
                    <td className="py-3 pr-3 font-mono tabular-nums text-xs text-ink">
                      {s.nisn || "-"}
                    </td>
                    <td className="py-3 px-3 font-semibold text-white">{s.nama}</td>
                    <td className="py-3 px-3 text-xs text-ink whitespace-nowrap">
                      Kelas {s.kelas}
                      {s.rombel ? `-${s.rombel}` : ""}{" "}
                      <span className="text-muted">(Fase {s.fase})</span>
                    </td>
                    <td className="py-3 px-3 text-xs text-ink">
                      {s.jk === "L" ? "Laki-laki" : s.jk === "P" ? "Perempuan" : "-"}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => void handleCopyUsername(s.username)}
                        title="Salin username"
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-sky-brand hover:underline"
                      >
                        <span>{s.username}</span>
                        {copiedUser === s.username ? (
                          <Check className="w-3.5 h-3.5 text-lime-brand" />
                        ) : (
                          <Copy className="w-3 h-3 opacity-70" />
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          s.active ? "text-lime-brand" : "text-danger"
                        }`}
                      >
                        {s.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      {confirmDelete === s.username ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDelete(s.username)}
                            className="h-8 px-3 rounded-lg bg-danger/15 border border-danger/50 text-xs font-semibold text-danger hover:bg-danger/25 transition"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="h-8 px-2.5 rounded-lg bg-panel-alt border border-line text-xs text-muted hover:text-ink transition"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(s)}
                            aria-label={`Ubah ${s.nama}`}
                            className="h-8 px-2.5 rounded-lg bg-panel-alt border border-line hover:border-sky-brand/60 text-xs font-semibold text-ink inline-flex items-center gap-1 transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Reset / Ubah</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(s.username)}
                            aria-label={`Hapus ${s.nama}`}
                            className="h-8 w-8 rounded-lg bg-panel-alt border border-line hover:border-danger/60 text-muted hover:text-danger grid place-items-center transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
