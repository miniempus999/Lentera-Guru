import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { AllowedUserRecord, EngineMode, UserRole } from "../types";
import {
  auth,
  db,
  handleFirestoreError,
  isBootstrapSuperAdminEmail,
  OperationType,
} from "./googleAuth";

export const EMAIL_ID_PATTERN = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;
export const SCHOOL_ID_PATTERN = /^[a-z0-9][a-z0-9_\-]{0,49}$/;
export const MAX_EMAIL_LENGTH = 120;
export const MAX_NAMA_LENGTH = 120;
export const MAX_SCHOOL_ID_LENGTH = 50;
export const MAX_SCHOOL_NAME_LENGTH = 120;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function normalizeSchoolId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SCHOOL_ID_LENGTH);
}

export function validateTeacherInput(email: string, nama: string): {
  email: string;
  nama: string;
} {
  const cleanEmail = normalizeEmail(email);
  const cleanNama = nama.trim().slice(0, MAX_NAMA_LENGTH);

  if (!cleanEmail || cleanEmail.length < 5 || cleanEmail.length > MAX_EMAIL_LENGTH) {
    throw new Error("Alamat email wajib diisi (maksimal 120 karakter).");
  }
  if (!EMAIL_ID_PATTERN.test(cleanEmail)) {
    throw new Error("Format alamat email tidak valid. Contoh: nama.guru@gmail.com");
  }
  if (!cleanNama) {
    throw new Error("Nama lengkap dan gelar wajib diisi.");
  }
  return { email: cleanEmail, nama: cleanNama };
}

function toDate(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  return null;
}

function parseRole(raw: unknown): UserRole {
  if (raw === "superadmin") return "superadmin";
  if (raw === "admin_sekolah") return "admin_sekolah";
  if (raw === "kepsek") return "kepsek";
  return "guru";
}

export async function listAllowedUsers(scopedSchoolId?: string): Promise<AllowedUserRecord[]> {
  const path = "allowed_users";
  try {
    const cleanSchoolId = scopedSchoolId ? scopedSchoolId.trim().toLowerCase() : "";
    const q = cleanSchoolId
      ? query(
          collection(db, path),
          where("schoolId", "==", cleanSchoolId),
          limit(200)
        )
      : query(collection(db, path), orderBy("email", "asc"), limit(200));

    const snap = await getDocs(q);
    const items: AllowedUserRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as {
        email?: string;
        nama?: string;
        role?: string;
        schoolId?: string;
        schoolName?: string;
        active?: boolean;
        createdAt?: unknown;
        updatedAt?: unknown;
        createdBy?: string;
      };
      items.push({
        email: data.email || d.id,
        nama: data.nama || "",
        role: parseRole(data.role),
        schoolId: typeof data.schoolId === "string" ? data.schoolId : "",
        schoolName: typeof data.schoolName === "string" ? data.schoolName : "",
        active: Boolean(data.active),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
        createdBy: data.createdBy || "",
      });
    });
    items.sort((a, b) => a.email.localeCompare(b.email));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAllowedUser(params: {
  email: string;
  nama: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  active: boolean;
  allowUpsert?: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk ulang.");
  }
  const { email, nama } = validateTeacherInput(params.email, params.nama);
  const schoolId = normalizeSchoolId(params.schoolId || "");
  const schoolName = (params.schoolName || "").trim().slice(0, MAX_SCHOOL_NAME_LENGTH);
  if (schoolId && !SCHOOL_ID_PATTERN.test(schoolId)) {
    throw new Error("ID sekolah hanya boleh berisi huruf kecil, angka, strip (-), atau garis bawah (_).");
  }
  if (params.role === "admin_sekolah" && !schoolId) {
    throw new Error("Admin Sekolah wajib memilih sekolah terlebih dahulu.");
  }

  const path = `allowed_users/${email}`;
  try {
    const ref = doc(db, "allowed_users", email);
    const finalRole: UserRole = isBootstrapSuperAdminEmail(email) ? "superadmin" : params.role;
    const finalActive = isBootstrapSuperAdminEmail(email) ? true : params.active;

    if (params.allowUpsert) {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        const updatePayload: Record<string, unknown> = {
          nama,
          role: finalRole,
          active: finalActive,
          updatedAt: serverTimestamp(),
        };
        if (schoolId) {
          updatePayload.schoolId = schoolId;
          updatePayload.schoolName = schoolName;
        } else {
          updatePayload.schoolId = "";
          updatePayload.schoolName = "";
        }
        await updateDoc(ref, updatePayload);
        return;
      }
    }

    const createPayload: Record<string, unknown> = {
      email,
      nama,
      role: finalRole,
      active: finalActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: uid,
    };
    if (schoolId) {
      createPayload.schoolId = schoolId;
      if (schoolName) createPayload.schoolName = schoolName;
    }
    await setDoc(ref, createPayload);
  } catch (error) {
    handleFirestoreError(error, params.allowUpsert ? OperationType.WRITE : OperationType.CREATE, path);
  }
}

export async function updateAllowedUser(params: {
  email: string;
  nama: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  active: boolean;
}): Promise<void> {
  const { email, nama } = validateTeacherInput(params.email, params.nama);
  const schoolId = normalizeSchoolId(params.schoolId || "");
  const schoolName = (params.schoolName || "").trim().slice(0, MAX_SCHOOL_NAME_LENGTH);
  if (params.role === "admin_sekolah" && !schoolId) {
    throw new Error("Admin Sekolah wajib memiliki sekolah yang dipilih.");
  }

  const path = `allowed_users/${email}`;
  try {
    const payload: Record<string, unknown> = {
      nama,
      role: isBootstrapSuperAdminEmail(email) ? "superadmin" : params.role,
      schoolId,
      schoolName: schoolId ? schoolName : "",
      active: isBootstrapSuperAdminEmail(email) ? true : params.active,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, "allowed_users", email), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAllowedUser(rawEmail: string): Promise<void> {
  const email = normalizeEmail(rawEmail);
  if (isBootstrapSuperAdminEmail(email)) {
    throw new Error("Akun SuperAdmin utama tidak dapat dihapus.");
  }
  const path = `allowed_users/${email}`;
  try {
    await deleteDoc(doc(db, "allowed_users", email));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadGlobalEngineMode(): Promise<EngineMode | null> {
  const path = "app_settings/ai";
  try {
    const snap = await getDoc(doc(db, "app_settings", "ai"));
    if (!snap.exists()) return null;
    const mode = snap.data()?.engineMode as EngineMode | undefined;
    return mode || null;
  } catch {
    return null;
  }
}

export async function saveGlobalEngineMode(engineMode: EngineMode): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error("Sesi login tidak ditemukan.");
  }
  const path = "app_settings/ai";
  try {
    await setDoc(doc(db, "app_settings", "ai"), {
      engineMode,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
