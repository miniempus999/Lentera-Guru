import React, { useEffect, useState } from "react";
import {
  Building2,
  CloudDownload,
  CloudUpload,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Save,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { IMAGE_SLOTS } from "../constants";
import {
  GoogleUserProfile,
  IdentityImages,
  ImageSlotKey,
  SchoolIdentity,
  StaffCertification,
  StaffEducation,
  StaffEmploymentStatus,
  StaffGender,
  StaffProfileRecord,
} from "../types";
import { compressImageFile } from "../utils/export";
import { safeImageDataUrl } from "../utils/sanitize";
import {
  deleteSchoolStaffProfile,
  fetchMyStaffProfile,
  fetchSchoolSharedIdentity,
  fetchSchoolStaffDirectory,
  getGolonganOptions,
  roleDisplayLabel,
  saveMyStaffProfile,
  saveSchoolSharedIdentity,
  StaffProfilePayload,
} from "../utils/staffSync";

interface IdentitySectionProps {
  user: GoogleUserProfile;
  identity: SchoolIdentity;
  images: IdentityImages;
  getAuthToken: () => Promise<string | null>;
  onChangeIdentity: (patch: Partial<SchoolIdentity>) => void;
  onSaveIdentity: () => void;
  onUpdateImage: (key: ImageSlotKey, dataUrl: string | undefined) => void;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition";
const labelCls = "text-xs font-semibold text-muted";

export const IdentitySection: React.FC<IdentitySectionProps> = ({
  user,
  identity,
  images,
  getAuthToken,
  onChangeIdentity,
  onSaveIdentity,
  onUpdateImage,
  onNotify,
}) => {
  const isSuper = user.role === "superadmin";
  const isSchoolAdmin = user.role === "admin_sekolah";
  const canEditSharedSchool = isSuper || isSchoolAdmin;
  const canViewDirectory =
    isSuper || isSchoolAdmin || user.role === "kepsek";

  // Layer 1 shared school state
  const [targetSchoolId, setTargetSchoolId] = useState<string>(user.schoolId || "");
  const [schoolList, setSchoolList] = useState<Array<{ schoolId: string; schoolName: string }>>([]);
  const [sharedUpdatedAt, setSharedUpdatedAt] = useState<string>("");
  const [loadingShared, setLoadingShared] = useState(false);
  const [savingShared, setSavingShared] = useState(false);

  // Layer 2 personal GTK profile state
  const [staffForm, setStaffForm] = useState<StaffProfilePayload>({
    nama: identity.guru || user.displayName || "",
    gender: "",
    nip: identity.nip_guru || "",
    nuptk: "",
    employmentStatus: "",
    golongan: "",
    mainRole:
      user.role === "kepsek"
        ? "Kepala Sekolah"
        : user.role === "admin_sekolah"
          ? "Admin Sekolah"
          : "Guru Kelas",
    teachingSubject: "",
    education: "S1",
    certification: "",
    phone: "",
    extraTask: "",
  });
  const [staffUpdatedAt, setStaffUpdatedAt] = useState<string>("");
  const [savingStaff, setSavingStaff] = useState(false);
  const [loadingStaff, setLoadingStaff] = useState(false);

  // Directory preview for Kepsek / Admin Sekolah / SuperAdmin
  const [directory, setDirectory] = useState<StaffProfileRecord[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string>("");

  const applySharedToIdentity = (profile: {
    pemda: string;
    dinas: string;
    sekolah: string;
    npsn: string;
    alamat: string;
    kepsek: string;
    nip_kepsek: string;
    tahun: string;
    semester: "Ganjil" | "Genap";
    kota: string;
    tanggal: string;
  }) => {
    onChangeIdentity({
      pemda: profile.pemda || identity.pemda,
      dinas: profile.dinas || identity.dinas,
      sekolah: profile.sekolah || identity.sekolah,
      npsn: profile.npsn || identity.npsn,
      alamat: profile.alamat || identity.alamat,
      kepsek: profile.kepsek || identity.kepsek,
      nip_kepsek: profile.nip_kepsek || identity.nip_kepsek,
      tahun: profile.tahun || identity.tahun,
      semester: profile.semester || identity.semester,
      kota: profile.kota || identity.kota,
      tanggal: profile.tanggal || identity.tanggal,
    });
  };

  const loadSyncData = async (overrideSchoolId?: string) => {
    const token = await getAuthToken();
    if (!token) return;

    setLoadingShared(true);
    setLoadingStaff(true);
    try {
      const [sharedRes, myRes] = await Promise.all([
        fetchSchoolSharedIdentity(token, isSuper ? overrideSchoolId ?? targetSchoolId : undefined),
        fetchMyStaffProfile(token),
      ]);

      if (sharedRes.schools) setSchoolList(sharedRes.schools);
      if (sharedRes.schoolId && !overrideSchoolId) setTargetSchoolId(sharedRes.schoolId);
      setSharedUpdatedAt(sharedRes.profile?.updatedAt || "");

      if (myRes) {
        setStaffForm({
          nama: myRes.nama || identity.guru || user.displayName || "",
          gender: myRes.gender || "",
          nip: myRes.nip || identity.nip_guru || "",
          nuptk: myRes.nuptk || "",
          employmentStatus: myRes.employmentStatus || "",
          golongan: myRes.golongan || "",
          mainRole: myRes.mainRole || "",
          teachingSubject: myRes.teachingSubject || "",
          education: myRes.education || "",
          certification: myRes.certification || "",
          phone: myRes.phone || "",
          extraTask: myRes.extraTask || "",
        });
        setStaffUpdatedAt(myRes.updatedAt || "");
      }
    } catch {
      // Silent fallback if server not reachable yet
    } finally {
      setLoadingShared(false);
      setLoadingStaff(false);
    }

    if (canViewDirectory) {
      setLoadingDirectory(true);
      try {
        const dirRes = await fetchSchoolStaffDirectory(
          token,
          isSuper ? overrideSchoolId ?? targetSchoolId : undefined
        );
        setDirectory(dirRes.profiles);
      } catch {
        setDirectory([]);
      } finally {
        setLoadingDirectory(false);
      }
    }
  };

  useEffect(() => {
    void loadSyncData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid, user.schoolId]);

  const handlePullSharedIdentity = async (schoolIdParam?: string) => {
    const token = await getAuthToken();
    if (!token) {
      onNotify("Sesi login berakhir. Silakan masuk ulang.", "error");
      return;
    }
    setLoadingShared(true);
    try {
      const res = await fetchSchoolSharedIdentity(token, isSuper ? schoolIdParam ?? targetSchoolId : undefined);
      if (res.schools) setSchoolList(res.schools);
      if (res.schoolId) setTargetSchoolId(res.schoolId);
      if (!res.profile) {
        setSharedUpdatedAt("");
        onNotify("Admin Sekolah belum menyimpan identitas bersama untuk sekolah ini.", "info");
        return;
      }
      applySharedToIdentity(res.profile);
      setSharedUpdatedAt(res.profile.updatedAt);
      onNotify(`Identitas "${res.profile.sekolah}" berhasil ditarik ke formulir Anda.`, "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menarik identitas sekolah.", "error");
    } finally {
      setLoadingShared(false);
    }
  };

  const handleSaveSharedSchool = async () => {
    const token = await getAuthToken();
    if (!token) {
      onNotify("Sesi login berakhir. Silakan masuk ulang.", "error");
      return;
    }
    const chosenSchoolId = isSuper ? targetSchoolId : user.schoolId || "";
    if (!chosenSchoolId) {
      onNotify("Pilih sekolah terlebih dahulu sebelum membagikan identitas.", "error");
      return;
    }
    if (!identity.sekolah.trim()) {
      onNotify("Nama Sekolah wajib diisi terlebih dahulu.", "error");
      return;
    }
    setSavingShared(true);
    try {
      const res = await saveSchoolSharedIdentity(token, {
        schoolId: chosenSchoolId,
        pemda: identity.pemda,
        dinas: identity.dinas,
        sekolah: identity.sekolah,
        npsn: identity.npsn,
        alamat: identity.alamat,
        kepsek: identity.kepsek,
        nip_kepsek: identity.nip_kepsek,
        tahun: identity.tahun,
        semester: identity.semester,
        kota: identity.kota,
        tanggal: identity.tanggal,
      });
      setSharedUpdatedAt(res.profile.updatedAt);
      onSaveIdentity();
      onNotify(res.message, "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan identitas sekolah.", "error");
    } finally {
      setSavingShared(false);
    }
  };

  const handleSavePersonalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = await getAuthToken();
    if (!token) {
      onNotify("Sesi login berakhir. Silakan masuk ulang.", "error");
      return;
    }
    const cleanNama = (staffForm.nama || identity.guru || user.displayName || "").trim();
    if (!cleanNama) {
      onNotify("Nama lengkap dan gelar wajib diisi.", "error");
      return;
    }
    setSavingStaff(true);
    try {
      const payload: StaffProfilePayload = {
        ...staffForm,
        nama: cleanNama,
        nip: staffForm.nip.trim(),
      };
      const res = await saveMyStaffProfile(token, payload);
      setStaffUpdatedAt(res.profile.updatedAt);
      // Mirror nama & nip back to local identity KOP immediately
      onChangeIdentity({ guru: res.profile.nama, nip_guru: res.profile.nip });
      onNotify(res.message, "success");
      if (canViewDirectory) {
        const dirRes = await fetchSchoolStaffDirectory(token, isSuper ? targetSchoolId : undefined);
        setDirectory(dirRes.profiles);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menyimpan biodata GTK.", "error");
    } finally {
      setSavingStaff(false);
    }
  };

  const handleDeleteDirectoryEntry = async (record: StaffProfileRecord) => {
    const token = await getAuthToken();
    if (!token) return;
    setDeletingKey(record.accountKey);
    try {
      const msg = await deleteSchoolStaffProfile(token, record.accountKey);
      setDirectory((prev) => prev.filter((p) => p.accountKey !== record.accountKey));
      onNotify(msg, "info");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal menghapus data GTK.", "error");
    } finally {
      setDeletingKey("");
    }
  };

  const handleFileChange = async (key: ImageSlotKey, file?: File | null) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      onNotify("Format gambar harus PNG, JPG, atau WebP.", "error");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onNotify("Ukuran gambar maksimal 3 MB.", "error");
      return;
    }
    try {
      const compressed = await compressImageFile(file, 260);
      onUpdateImage(key, compressed);
      onNotify("Gambar berhasil ditambahkan.", "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal memproses gambar.", "error");
    }
  };

  const formatShortTime = (iso: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
  };

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-muted">
            Sinkronisasi 2 Lapis <span aria-hidden="true">·</span> Sekolah &amp; Biodata GTK Pribadi
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-1">
            Identitas <span className="text-lime-brand">Sekolah</span> &amp; GTK
          </h1>
        </div>
        <button
          type="button"
          onClick={onSaveIdentity}
          className="h-10 px-4 rounded-xl bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-2 transition whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4 text-lime-brand" />
          Simpan Lokal (Perangkat Ini)
        </button>
      </div>

      {/* LAPIS 1: Identitas Sekolah & KOP */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-line">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-lime-brand shrink-0" />
              <h2 className="font-display font-bold text-base sm:text-lg text-white">
                Lapis 1 · Identitas Sekolah &amp; KOP Bersama
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted">
              {canEditSharedSchool
                ? "Diisi satu kali oleh Admin Sekolah agar seluruh Guru dan Kepala Sekolah di sekolah ini bisa menarik KOP otomatis."
                : "Tarik data resmi sekolah Anda agar KOP surat, NPSN, alamat, dan nama Kepala Sekolah langsung terisi."}
              {sharedUpdatedAt && (
                <span className="text-lime-brand"> · Tersimpan {formatShortTime(sharedUpdatedAt)}</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isSuper && schoolList.length > 0 && (
              <select
                aria-label="Pilih sekolah untuk sinkronisasi"
                value={targetSchoolId}
                onChange={(e) => {
                  const next = e.target.value;
                  setTargetSchoolId(next);
                  void loadSyncData(next);
                }}
                className="h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-lime-brand"
              >
                <option value="">Pilih Sekolah</option>
                {schoolList.map((s) => (
                  <option key={s.schoolId} value={s.schoolId}>
                    {s.schoolName}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              disabled={loadingShared}
              onClick={() => void handlePullSharedIdentity()}
              className="h-9 px-3.5 rounded-xl bg-panel-alt border border-line hover:border-sky-brand text-xs font-semibold text-sky-brand inline-flex items-center gap-1.5 transition whitespace-nowrap disabled:opacity-60"
            >
              {loadingShared ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CloudDownload className="w-3.5 h-3.5" />
              )}
              Tarik dari Sekolah
            </button>

            {canEditSharedSchool && (
              <button
                type="button"
                disabled={savingShared}
                onClick={() => void handleSaveSharedSchool()}
                className="h-9 px-4 rounded-xl bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap disabled:opacity-60"
              >
                {savingShared ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Simpan &amp; Bagikan ke Sekolah
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_pemda" className={labelCls}>
              Baris 1 (Pemerintah Daerah)
            </label>
            <input
              id="i_pemda"
              value={identity.pemda}
              onChange={(e) => onChangeIdentity({ pemda: e.target.value })}
              placeholder="PEMERINTAH KABUPATEN ..."
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_dinas" className={labelCls}>
              Baris 2 (Dinas / Kemenag)
            </label>
            <input
              id="i_dinas"
              value={identity.dinas}
              onChange={(e) => onChangeIdentity({ dinas: e.target.value })}
              placeholder="DINAS PENDIDIKAN DAN KEBUDAYAAN"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_sekolah" className={labelCls}>
              Nama Sekolah / Madrasah
            </label>
            <input
              id="i_sekolah"
              value={identity.sekolah}
              onChange={(e) => onChangeIdentity({ sekolah: e.target.value })}
              placeholder="SD NEGERI SUKOMORO 1"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_npsn" className={labelCls}>
              NPSN / NSM
            </label>
            <input
              id="i_npsn"
              value={identity.npsn}
              onChange={(e) => onChangeIdentity({ npsn: e.target.value })}
              placeholder="12345678"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="i_alamat" className={labelCls}>
              Alamat, Telepon, Email
            </label>
            <input
              id="i_alamat"
              value={identity.alamat}
              onChange={(e) => onChangeIdentity({ alamat: e.target.value })}
              placeholder="Jl. Pendidikan No. 1, Telp. (0xx) ..., Email ..."
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-line/70">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_kepsek" className={labelCls}>
              Kepala Sekolah / Madrasah
            </label>
            <input
              id="i_kepsek"
              value={identity.kepsek}
              onChange={(e) => onChangeIdentity({ kepsek: e.target.value })}
              placeholder="Nama & gelar"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_nip_kepsek" className={labelCls}>
              NIP Kepala Sekolah
            </label>
            <input
              id="i_nip_kepsek"
              value={identity.nip_kepsek}
              onChange={(e) => onChangeIdentity({ nip_kepsek: e.target.value })}
              placeholder="19700101 199501 1 001"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_tahun" className={labelCls}>
              Tahun Ajaran
            </label>
            <input
              id="i_tahun"
              value={identity.tahun}
              onChange={(e) => onChangeIdentity({ tahun: e.target.value })}
              placeholder="2026/2027"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_semester" className={labelCls}>
              Semester
            </label>
            <select
              id="i_semester"
              value={identity.semester}
              onChange={(e) =>
                onChangeIdentity({ semester: e.target.value as "Ganjil" | "Genap" })
              }
              className={inputCls}
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-1 lg:col-span-2">
            <label htmlFor="i_kota" className={labelCls}>
              Kota (Tanda Tangan)
            </label>
            <input
              id="i_kota"
              value={identity.kota}
              onChange={(e) => onChangeIdentity({ kota: e.target.value })}
              placeholder="Magetan"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-1 lg:col-span-2">
            <label htmlFor="i_tanggal" className={labelCls}>
              Tanggal Dokumen
            </label>
            <input
              id="i_tanggal"
              value={identity.tanggal}
              onChange={(e) => onChangeIdentity({ tanggal: e.target.value })}
              placeholder="14 Juli 2026"
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* LAPIS 2: Biodata Pribadi Guru / Tendik (Sinkron ke Database Guru & SK Pembagian Tugas) */}
      <form
        onSubmit={handleSavePersonalProfile}
        className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-line">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-5 h-5 text-sky-brand shrink-0" />
              <h2 className="font-display font-bold text-base sm:text-lg text-white">
                Lapis 2 · Biodata Pribadi Guru / Tendik
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-muted">
              Setiap akun mengisi datanya sendiri. Data ini otomatis ditarik oleh Kepala Sekolah ke{" "}
              <strong className="text-ink">Database Guru &amp; Tendik</strong>,{" "}
              <strong className="text-ink">Pembagian Jam Mengajar</strong>, dan{" "}
              <strong className="text-ink">SK Pembagian Tugas</strong>.
              {staffUpdatedAt && (
                <span className="text-sky-brand"> · Tersinkron {formatShortTime(staffUpdatedAt)}</span>
              )}
              {loadingStaff && !staffUpdatedAt && <span className="text-muted"> · Memuat...</span>}
            </p>
          </div>

          <button
            type="submit"
            disabled={savingStaff}
            className="h-9 px-4 rounded-xl bg-sky-brand text-[#061826] font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition whitespace-nowrap shrink-0 self-start md:self-auto disabled:opacity-60"
          >
            {savingStaff ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Simpan Biodata ke Sekolah
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-2">
            <label htmlFor="i_guru" className={labelCls}>
              Nama Lengkap &amp; Gelar (juga tampil di tanda tangan dokumen Anda)
            </label>
            <input
              id="i_guru"
              required
              value={staffForm.nama}
              onChange={(e) => {
                const v = e.target.value;
                setStaffForm((prev) => ({ ...prev, nama: v }));
                onChangeIdentity({ guru: v });
              }}
              placeholder="Budi Santoso, S.Pd."
              className={inputCls}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_gender" className={labelCls}>
              Jenis Kelamin
            </label>
            <select
              id="s_gender"
              value={staffForm.gender}
              onChange={(e) =>
                setStaffForm((prev) => ({ ...prev, gender: e.target.value as StaffGender }))
              }
              className={inputCls}
            >
              <option value="">Pilih</option>
              <option value="L">Laki-laki (L)</option>
              <option value="P">Perempuan (P)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_nip_guru" className={labelCls}>
              NIP / NIY
            </label>
            <input
              id="i_nip_guru"
              value={staffForm.nip}
              onChange={(e) => {
                const v = e.target.value;
                setStaffForm((prev) => ({ ...prev, nip: v }));
                onChangeIdentity({ nip_guru: v });
              }}
              placeholder="19900101 201501 2 001"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_nuptk" className={labelCls}>
              NUPTK (opsional)
            </label>
            <input
              id="s_nuptk"
              value={staffForm.nuptk}
              onChange={(e) => setStaffForm((prev) => ({ ...prev, nuptk: e.target.value }))}
              placeholder="16 digit NUPTK"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_status" className={labelCls}>
              Status Kepegawaian
            </label>
            <select
              id="s_status"
              value={staffForm.employmentStatus}
              onChange={(e) => {
                const nextStatus = e.target.value as StaffEmploymentStatus;
                const nextOpts = getGolonganOptions(nextStatus);
                setStaffForm((prev) => ({
                  ...prev,
                  employmentStatus: nextStatus,
                  golongan:
                    nextOpts.length > 0
                      ? nextOpts.some((o) => o.value === prev.golongan)
                        ? prev.golongan
                        : ""
                      : nextStatus
                        ? prev.golongan
                        : "",
                }));
              }}
              className={inputCls}
            >
              <option value="">Pilih Status</option>
              <option value="PNS">PNS</option>
              <option value="PPPK">PPPK</option>
              <option value="GTY">GTY</option>
              <option value="GTT / Honorer">GTT / Honorer</option>
              <option value="Tendik">Tendik</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_golongan" className={labelCls}>
              {staffForm.employmentStatus === "PNS"
                ? "Pangkat / Golongan (PNS)"
                : staffForm.employmentStatus === "PPPK"
                  ? "Golongan (PPPK)"
                  : "Golongan (opsional)"}
            </label>
            {staffForm.employmentStatus === "PNS" ||
            staffForm.employmentStatus === "PPPK" ? (
              <select
                id="s_golongan"
                value={staffForm.golongan}
                onChange={(e) =>
                  setStaffForm((prev) => ({ ...prev, golongan: e.target.value }))
                }
                className={inputCls}
              >
                <option value="">
                  {staffForm.employmentStatus === "PNS"
                    ? "Pilih Golongan PNS (I/a – IV/e)"
                    : "Pilih Golongan PPPK (I – XVII)"}
                </option>
                {getGolonganOptions(staffForm.employmentStatus).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="s_golongan"
                value={staffForm.golongan}
                onChange={(e) =>
                  setStaffForm((prev) => ({ ...prev, golongan: e.target.value }))
                }
                placeholder={
                  staffForm.employmentStatus
                    ? "Non-ASN / -"
                    : "Pilih status PNS / PPPK dulu"
                }
                className={inputCls}
              />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_mainRole" className={labelCls}>
              Tugas Utama / Jabatan
            </label>
            <input
              id="s_mainRole"
              value={staffForm.mainRole}
              onChange={(e) => setStaffForm((prev) => ({ ...prev, mainRole: e.target.value }))}
              placeholder="Contoh: Guru Kelas IV / Guru PJOK"
              className={inputCls}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_subject" className={labelCls}>
              Kelas / Mapel Diampu
            </label>
            <input
              id="s_subject"
              value={staffForm.teachingSubject}
              onChange={(e) =>
                setStaffForm((prev) => ({ ...prev, teachingSubject: e.target.value }))
              }
              placeholder="Contoh: Kelas IV-A / PJOK I–VI"
              className={inputCls}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_extra" className={labelCls}>
              Tugas Tambahan (opsional)
            </label>
            <input
              id="s_extra"
              value={staffForm.extraTask}
              onChange={(e) => setStaffForm((prev) => ({ ...prev, extraTask: e.target.value }))}
              placeholder="Wali Kelas IV-A, Pembina Pramuka"
              className={inputCls}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_edu" className={labelCls}>
              Pendidikan Terakhir
            </label>
            <select
              id="s_edu"
              value={staffForm.education}
              onChange={(e) =>
                setStaffForm((prev) => ({
                  ...prev,
                  education: e.target.value as StaffEducation,
                }))
              }
              className={inputCls}
            >
              <option value="">Pilih</option>
              <option value="SMA/SMK">SMA/SMK</option>
              <option value="D3">D3</option>
              <option value="S1">S1</option>
              <option value="S2">S2</option>
              <option value="S3">S3</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_cert" className={labelCls}>
              Status Sertifikasi
            </label>
            <select
              id="s_cert"
              value={staffForm.certification}
              onChange={(e) =>
                setStaffForm((prev) => ({
                  ...prev,
                  certification: e.target.value as StaffCertification,
                }))
              }
              className={inputCls}
            >
              <option value="">Pilih</option>
              <option value="Sudah">Sudah</option>
              <option value="Proses">Proses</option>
              <option value="Belum">Belum</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="s_phone" className={labelCls}>
              No. HP / WhatsApp
            </label>
            <input
              id="s_phone"
              type="tel"
              value={staffForm.phone}
              onChange={(e) => setStaffForm((prev) => ({ ...prev, phone: e.target.value }))}
              placeholder="0812xxxxxxxx"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div className="px-3.5 py-2.5 rounded-xl bg-sky-brand/10 border border-sky-brand/25 flex items-center gap-2.5 text-xs text-ink">
          <HardDrive className="w-4 h-4 text-sky-brand shrink-0" />
          <span>
            Akun Anda:{" "}
            <strong className="text-white">
              {roleDisplayLabel(user.role)}
              {user.schoolName ? ` · ${user.schoolName}` : ""}
            </strong>
            . Dokumen yang disimpan ke Google Drive tetap masuk ke folder{" "}
            <strong className="text-white">Perangkat Ajar AI</strong> di Drive pribadi Anda.
          </span>
        </div>
      </form>

      {/* Preview Directory (only for Kepsek, Admin Sekolah, SuperAdmin) */}
      {canViewDirectory && (
        <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-300 shrink-0" />
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  Daftar GTK Tersinkron ({directory.length})
                </h2>
              </div>
              <p className="text-xs text-muted">
                Otomatis terbaca di Ruang Kepala Sekolah pada menu{" "}
                <strong className="text-ink">Database Guru &amp; Tendik</strong>,{" "}
                <strong className="text-ink">Pembagian Jam Mengajar</strong>, dan{" "}
                <strong className="text-ink">SK Pembagian Tugas</strong>.
              </p>
            </div>

            <button
              type="button"
              disabled={loadingDirectory}
              onClick={() => void loadSyncData(targetSchoolId)}
              className="h-9 px-3.5 rounded-xl bg-panel-alt border border-line hover:border-amber-400/60 text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              {loadingDirectory ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Segarkan
            </button>
          </div>

          {directory.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted border-t border-line">
              Belum ada akun guru/tendik di sekolah ini yang menyimpan biodata Lapis 2.
            </div>
          ) : (
            <div className="overflow-x-auto border-t border-line pt-2">
              <table className="w-full text-xs border-collapse min-w-[720px]">
                <thead>
                  <tr className="border-b border-line text-left text-muted">
                    <th className="py-2.5 pr-3">Nama</th>
                    <th className="py-2.5 pr-3">Peran</th>
                    <th className="py-2.5 pr-3">NIP / NIY</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Tugas Utama / Mapel</th>
                    <th className="py-2.5 pr-3">No. HP</th>
                    {canEditSharedSchool && <th className="py-2.5 text-right">Hapus</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {directory.map((p) => (
                    <tr key={p.accountKey} className="hover:bg-panel-alt/40">
                      <td className="py-2.5 pr-3 font-semibold text-white">
                        {p.nama}
                        {p.gender ? ` (${p.gender})` : ""}
                      </td>
                      <td className="py-2.5 pr-3 text-muted">{roleDisplayLabel(p.role)}</td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-ink">
                        {p.nip || "-"}
                      </td>
                      <td className="py-2.5 pr-3 text-muted">
                        {[p.employmentStatus, p.golongan].filter(Boolean).join(" · ") || "-"}
                      </td>
                      <td className="py-2.5 pr-3 text-ink">
                        {[p.mainRole, p.teachingSubject].filter(Boolean).join(" · ") || "-"}
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-muted">
                        {p.phone || "-"}
                      </td>
                      {canEditSharedSchool && (
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            disabled={deletingKey === p.accountKey}
                            onClick={() => void handleDeleteDirectoryEntry(p)}
                            className="text-xs text-danger hover:underline disabled:opacity-50"
                          >
                            {deletingKey === p.accountKey ? "..." : "Hapus"}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Uploads */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <ImageIcon className="w-5 h-5 text-lime-brand shrink-0" />
          <h2 className="font-display font-bold text-base sm:text-lg text-white">
            Logo, Tanda Tangan &amp; Stempel
          </h2>
        </div>
        <p className="text-sm text-muted mb-5">
          Gunakan PNG transparan agar hasil cetak tajam. Posisi stempel dan TTD kepala sekolah bisa
          digeser langsung di halaman Hasil Dokumen.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {IMAGE_SLOTS.map(({ key, label }) => {
            const src = safeImageDataUrl(images[key]);
            return (
              <div
                key={key}
                className="relative min-h-[132px] rounded-xl border border-dashed border-line hover:border-lime-brand bg-panel-alt/60 hover:bg-lime-brand/5 transition flex flex-col items-center justify-center p-3 text-center"
              >
                <label className="w-full h-full flex flex-col items-center justify-center gap-2 cursor-pointer">
                  {src ? (
                    <img
                      src={src}
                      alt={label}
                      className="max-h-16 max-w-full object-contain bg-white rounded-md p-1"
                    />
                  ) : (
                    <CloudUpload className="w-6 h-6 text-amber-brand" />
                  )}
                  <span className="text-xs font-semibold text-muted leading-snug">{label}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handleFileChange(key, file);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>

                {src && (
                  <button
                    type="button"
                    aria-label={`Hapus ${label}`}
                    onClick={() => onUpdateImage(key, undefined)}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-danger text-white grid place-items-center hover:brightness-110 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
