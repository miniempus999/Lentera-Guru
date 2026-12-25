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
export const MAX_EMAIL_LENGTH = 120;
export const MAX_NAMA_LENGTH = 120;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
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

export async function listAllowedUsers(): Promise<AllowedUserRecord[]> {
  const path = "allowed_users";
  try {
    const q = query(collection(db, path), orderBy("email", "asc"), limit(200));
    const snap = await getDocs(q);
    const items: AllowedUserRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as {
        email?: string;
        nama?: string;
        role?: string;
        active?: boolean;
        createdAt?: unknown;
        updatedAt?: unknown;
        createdBy?: string;
      };
      items.push({
        email: data.email || d.id,
        nama: data.nama || "",
        role: data.role === "superadmin" ? "superadmin" : "guru",
        active: Boolean(data.active),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
        createdBy: data.createdBy || "",
      });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAllowedUser(params: {
  email: string;
  nama: string;
  role: UserRole;
  active: boolean;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk ulang.");
  }
  const { email, nama } = validateTeacherInput(params.email, params.nama);
  const path = `allowed_users/${email}`;

  try {
    const ref = doc(db, "allowed_users", email);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        nama,
        role: isBootstrapSuperAdminEmail(email) ? "superadmin" : params.role,
        active: isBootstrapSuperAdminEmail(email) ? true : params.active,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(ref, {
      email,
      nama,
      role: isBootstrapSuperAdminEmail(email) ? "superadmin" : params.role,
      active: isBootstrapSuperAdminEmail(email) ? true : params.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateAllowedUser(params: {
  email: string;
  nama: string;
  role: UserRole;
  active: boolean;
}): Promise<void> {
  const { email, nama } = validateTeacherInput(params.email, params.nama);
  const path = `allowed_users/${email}`;
  try {
    await updateDoc(doc(db, "allowed_users", email), {
      nama,
      role: isBootstrapSuperAdminEmail(email) ? "superadmin" : params.role,
      active: isBootstrapSuperAdminEmail(email) ? true : params.active,
      updatedAt: serverTimestamp(),
    });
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
