import {
  SchoolSharedProfile,
  StaffCertification,
  StaffEducation,
  StaffEmploymentStatus,
  StaffGender,
  StaffProfileRecord,
} from "../types";

export interface StaffProfilePayload {
  nama: string;
  gender: StaffGender;
  nip: string;
  nuptk: string;
  employmentStatus: StaffEmploymentStatus;
  golongan: string;
  mainRole: string;
  teachingSubject: string;
  education: StaffEducation;
  certification: StaffCertification;
  phone: string;
  extraTask: string;
}

export const PNS_GOLONGAN_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "I/a", label: "I/a · Juru Muda" },
  { value: "I/b", label: "I/b · Juru Muda Tk. I" },
  { value: "I/c", label: "I/c · Juru" },
  { value: "I/d", label: "I/d · Juru Tk. I" },
  { value: "II/a", label: "II/a · Pengatur Muda" },
  { value: "II/b", label: "II/b · Pengatur Muda Tk. I" },
  { value: "II/c", label: "II/c · Pengatur" },
  { value: "II/d", label: "II/d · Pengatur Tk. I" },
  { value: "III/a", label: "III/a · Penata Muda" },
  { value: "III/b", label: "III/b · Penata Muda Tk. I" },
  { value: "III/c", label: "III/c · Penata" },
  { value: "III/d", label: "III/d · Penata Tk. I" },
  { value: "IV/a", label: "IV/a · Pembina" },
  { value: "IV/b", label: "IV/b · Pembina Tk. I" },
  { value: "IV/c", label: "IV/c · Pembina Utama Muda" },
  { value: "IV/d", label: "IV/d · Pembina Utama Madya" },
  { value: "IV/e", label: "IV/e · Pembina Utama" },
];

export const PPPK_GOLONGAN_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "Golongan I", label: "Golongan I (SD)" },
  { value: "Golongan II", label: "Golongan II" },
  { value: "Golongan III", label: "Golongan III" },
  { value: "Golongan IV", label: "Golongan IV (SMP)" },
  { value: "Golongan V", label: "Golongan V (SMA/SMK)" },
  { value: "Golongan VI", label: "Golongan VI (D2)" },
  { value: "Golongan VII", label: "Golongan VII (D3)" },
  { value: "Golongan VIII", label: "Golongan VIII" },
  { value: "Golongan IX", label: "Golongan IX (S1/D4)" },
  { value: "Golongan X", label: "Golongan X (S2)" },
  { value: "Golongan XI", label: "Golongan XI (S3)" },
  { value: "Golongan XII", label: "Golongan XII" },
  { value: "Golongan XIII", label: "Golongan XIII" },
  { value: "Golongan XIV", label: "Golongan XIV" },
  { value: "Golongan XV", label: "Golongan XV" },
  { value: "Golongan XVI", label: "Golongan XVI" },
  { value: "Golongan XVII", label: "Golongan XVII" },
];

export function getGolonganOptions(
  status: StaffEmploymentStatus
): Array<{ value: string; label: string }> {
  if (status === "PNS") return PNS_GOLONGAN_OPTIONS;
  if (status === "PPPK") return PPPK_GOLONGAN_OPTIONS;
  return [];
}

export interface SchoolIdentityResponse {
  schoolId: string;
  canEditSchoolIdentity: boolean;
  profile: SchoolSharedProfile | null;
  schools?: Array<{ schoolId: string; schoolName: string }>;
}

export async function fetchSchoolSharedIdentity(
  authToken: string,
  schoolId?: string
): Promise<SchoolIdentityResponse> {
  const qs = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : "";
  const res = await fetch(`/api/school/identity${qs}`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    schoolId?: string;
    canEditSchoolIdentity?: boolean;
    profile?: SchoolSharedProfile | null;
    schools?: Array<{ schoolId: string; schoolName: string }>;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat identitas sekolah.");
  }
  return {
    schoolId: data.schoolId || "",
    canEditSchoolIdentity: Boolean(data.canEditSchoolIdentity),
    profile: data.profile || null,
    schools: Array.isArray(data.schools) ? data.schools : undefined,
  };
}

export async function saveSchoolSharedIdentity(
  authToken: string,
  payload: Omit<SchoolSharedProfile, "updatedAt" | "updatedBy">
): Promise<{ message: string; profile: SchoolSharedProfile }> {
  const res = await fetch("/api/school/identity", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    message?: string;
    profile?: SchoolSharedProfile;
  };
  if (!res.ok || !data.ok || !data.profile) {
    throw new Error(data.error || "Gagal menyimpan identitas sekolah bersama.");
  }
  return {
    message: data.message || "Identitas sekolah berhasil disimpan untuk seluruh akun.",
    profile: data.profile,
  };
}

export async function fetchMyStaffProfile(
  authToken: string
): Promise<StaffProfileRecord | null> {
  const res = await fetch("/api/me/staff-profile", {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    profile?: StaffProfileRecord | null;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat biodata GTK Anda.");
  }
  return data.profile || null;
}

export async function saveMyStaffProfile(
  authToken: string,
  payload: StaffProfilePayload
): Promise<{ message: string; profile: StaffProfileRecord }> {
  const res = await fetch("/api/me/staff-profile", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    message?: string;
    profile?: StaffProfileRecord;
  };
  if (!res.ok || !data.ok || !data.profile) {
    throw new Error(data.error || "Gagal menyimpan biodata GTK Anda.");
  }
  return {
    message: data.message || "Biodata GTK tersinkron ke sekolah.",
    profile: data.profile,
  };
}

export async function fetchSchoolStaffDirectory(
  authToken: string,
  schoolId?: string
): Promise<{ schoolId: string; profiles: StaffProfileRecord[] }> {
  const qs = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : "";
  const res = await fetch(`/api/school/staff-directory${qs}`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    schoolId?: string;
    profiles?: StaffProfileRecord[];
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat daftar GTK sekolah.");
  }
  return {
    schoolId: data.schoolId || "",
    profiles: Array.isArray(data.profiles) ? data.profiles : [],
  };
}

export async function deleteSchoolStaffProfile(
  authToken: string,
  accountKey: string
): Promise<string> {
  const res = await fetch(
    `/api/school/staff-directory/${encodeURIComponent(accountKey)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
    message?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menghapus data GTK.");
  }
  return data.message || "Data GTK berhasil dihapus.";
}

export function roleDisplayLabel(role: StaffProfileRecord["role"]): string {
  if (role === "superadmin") return "SuperAdmin";
  if (role === "admin_sekolah") return "Admin Sekolah";
  if (role === "kepsek") return "Kepala Sekolah";
  return "Guru";
}

/**
 * Map synced school GTK accounts directly to the "Database Guru & Tendik" Excel columns:
 * ["No", "Nama Lengkap & Gelar", "L/P", "NIP / NIY", "NUPTK", "Status Kepegawaian", "Pangkat / Golongan", "Tugas Utama", "Pendidikan", "Sertifikasi", "No. HP"]
 */
export function mapStaffToDatabaseGtkRows(staff: StaffProfileRecord[]): string[][] {
  return staff.map((p, idx) => [
    String(idx + 1),
    p.nama || p.username || p.email || "-",
    p.gender || "-",
    p.nip || "-",
    p.nuptk || "-",
    p.employmentStatus || "-",
    p.golongan || "-",
    p.mainRole || roleDisplayLabel(p.role),
    p.education || "-",
    p.certification || "-",
    p.phone || "-",
  ]);
}

/**
 * Map synced school GTK accounts directly to the "Daftar Pembagian Jam Mengajar" Excel columns:
 * ["No", "Nama Guru", "Mata Pelajaran", "Kelas", "Jumlah Jam/Minggu", "Tugas Tambahan", "Ekuivalensi JP", "Total JP"]
 */
export function mapStaffToPembagianJpRows(staff: StaffProfileRecord[]): string[][] {
  return staff.map((p, idx) => {
    const rawSubject = (p.teachingSubject || p.mainRole || roleDisplayLabel(p.role)).trim();
    const isKepsek = p.role === "kepsek" || /kepala/i.test(p.mainRole);
    const defaultJp = isKepsek ? "0" : "24";
    const defaultEkuiv = isKepsek ? "24" : p.extraTask.trim() ? "2" : "0";
    const total = String(Number(defaultJp) + Number(defaultEkuiv));
    return [
      String(idx + 1),
      p.nama || p.username || p.email || "-",
      rawSubject,
      p.teachingSubject ? "-" : "I–VI",
      defaultJp,
      p.extraTask || "-",
      defaultEkuiv,
      total,
    ];
  });
}

/**
 * Format synced staff directory into a clean prompt block for SK Pembagian Tugas AI generation.
 */
export function formatStaffRosterForPrompt(staff: StaffProfileRecord[]): string {
  if (!staff.length) return "";
  const lines = staff.map((p, idx) => {
    const parts = [
      `${idx + 1}. ${p.nama || p.username || p.email}`,
      p.nip ? `NIP/NIY: ${p.nip}` : "NIP/NIY: -",
      p.employmentStatus ? `Status: ${p.employmentStatus}` : "",
      p.golongan ? `Golongan: ${p.golongan}` : "",
      `Jabatan/Tugas Utama: ${p.mainRole || roleDisplayLabel(p.role)}`,
      p.teachingSubject ? `Kelas/Mapel Diampu: ${p.teachingSubject}` : "",
      p.extraTask ? `Tugas Tambahan: ${p.extraTask}` : "",
    ].filter(Boolean);
    return parts.join(" | ");
  });
  return lines.join("\n");
}
