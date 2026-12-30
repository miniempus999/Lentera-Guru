import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  setPersistence,
  signInWithEmailAndPassword,
  type User,
} from "firebase/auth";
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
import firebaseConfig from "../../firebase-applet-config.json";
import { GoogleUserProfile, LocalUserRecord, SchoolRecord, UserRole } from "../types";
import {
  MAX_NAMA_LENGTH,
  MAX_SCHOOL_NAME_LENGTH,
  normalizeSchoolId,
  SCHOOL_ID_PATTERN,
} from "./allowedUsers";
import { auth, db, handleFirestoreError, OperationType } from "./googleAuth";

export const STAFF_SYNTHETIC_DOMAIN = "guru.lentera.local";
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._\-]{2,39}$/;
export const MAX_USERNAME_LENGTH = 40;
export const MIN_USERNAME_LENGTH = 3;
export const MIN_PASSWORD_LENGTH = 6;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function usernameToSyntheticEmail(username: string): string {
  return `${normalizeUsername(username)}@${STAFF_SYNTHETIC_DOMAIN}`;
}

export function isSyntheticStaffEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  const suffix = `@${STAFF_SYNTHETIC_DOMAIN}`;
  if (!clean.endsWith(suffix)) return false;
  const username = clean.slice(0, -suffix.length);
  return USERNAME_PATTERN.test(username);
}

export function syntheticEmailToUsername(email: string): string {
  const clean = email.trim().toLowerCase();
  const suffix = `@${STAFF_SYNTHETIC_DOMAIN}`;
  if (!clean.endsWith(suffix)) return "";
  const username = clean.slice(0, -suffix.length);
  return USERNAME_PATTERN.test(username) ? username : "";
}

function parseRole(raw: unknown): UserRole {
  if (raw === "superadmin") return "superadmin";
  if (raw === "admin_sekolah") return "admin_sekolah";
  if (raw === "kepsek") return "kepsek";
  return "guru";
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === "string") return val;
  return "";
}

function getCreatorApp(): FirebaseApp {
  const name = "staff-account-creator";
  const existing = getApps().find((a) => a.name === name);
  return existing || initializeApp(firebaseConfig, name);
}

function mapFirebaseAuthCreateError(err: unknown): Error {
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  if (code === "auth/operation-not-allowed") {
    return new Error(
      "Metode login Email/Password belum aktif di Firebase. Buka Firebase Console → Authentication → Sign-in method → aktifkan Email/Password terlebih dahulu."
    );
  }
  if (code === "auth/email-already-in-use") {
    return new Error(
      "Username tersebut sudah terdaftar di sistem autentikasi. Gunakan username lain."
    );
  }
  if (code === "auth/weak-password") {
    return new Error("Password terlalu pendek. Gunakan minimal 6 karakter.");
  }
  if (code === "auth/invalid-email") {
    return new Error(
      "Format username tidak valid. Gunakan huruf kecil, angka, titik, strip, atau garis bawah (3–40 karakter)."
    );
  }
  if (code === "auth/network-request-failed") {
    return new Error("Koneksi jaringan bermasalah. Periksa internet Anda lalu coba lagi.");
  }
  return new Error(
    err instanceof Error ? err.message : "Gagal membuat akun autentikasi di Firebase."
  );
}

export function isFirebaseLoginFallbackCode(err: unknown): boolean {
  const code =
    err && typeof err === "object" && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  return (
    code === "auth/operation-not-allowed" ||
    code === "auth/user-not-found" ||
    code === "auth/invalid-credential" ||
    code === "auth/invalid-login-credentials"
  );
}

// --- Schools Registry (Client-side Firestore SDK, zero server IAM required) ---

export async function listSchoolsFirestore(scopedSchoolId?: string): Promise<SchoolRecord[]> {
  const path = "schools";
  try {
    const cleanSchoolId = normalizeSchoolId(scopedSchoolId || "");
    const q = cleanSchoolId
      ? query(collection(db, path), where("schoolId", "==", cleanSchoolId), limit(100))
      : query(collection(db, path), orderBy("schoolName", "asc"), limit(200));

    const snap = await getDocs(q);
    const items: SchoolRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as {
        schoolId?: string;
        schoolName?: string;
        createdAt?: unknown;
        updatedAt?: unknown;
        createdBy?: string;
      };
      items.push({
        schoolId: data.schoolId || d.id,
        schoolName: data.schoolName || d.id,
        hasCustomGeminiKey: false,
        hasCustomGroqKey: false,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
        createdBy: data.createdBy || "",
      });
    });
    items.sort((a, b) => a.schoolName.localeCompare(b.schoolName));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertSchoolFirestore(params: {
  schoolId: string;
  schoolName: string;
}): Promise<{ message: string; school: SchoolRecord }> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk ulang.");
  }
  const schoolId = normalizeSchoolId(params.schoolId);
  const schoolName = params.schoolName.trim().slice(0, MAX_SCHOOL_NAME_LENGTH);

  if (!schoolId || !SCHOOL_ID_PATTERN.test(schoolId)) {
    throw new Error("ID Sekolah wajib diisi (huruf kecil, angka, strip (-), atau garis bawah (_)).");
  }
  if (!schoolName) {
    throw new Error("Nama resmi sekolah wajib diisi.");
  }

  const path = `schools/${schoolId}`;
  try {
    const ref = doc(db, "schools", schoolId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        schoolName,
        updatedAt: serverTimestamp(),
      });
      return {
        message: `Data sekolah "${schoolName}" berhasil diperbarui di Firestore.`,
        school: {
          schoolId,
          schoolName,
          hasCustomGeminiKey: false,
          hasCustomGroqKey: false,
          createdAt: toIsoString(existing.data()?.createdAt),
          updatedAt: new Date().toISOString(),
          createdBy: String(existing.data()?.createdBy || uid),
        },
      };
    }

    await setDoc(ref, {
      schoolId,
      schoolName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: uid,
    });
    return {
      message: `Sekolah "${schoolName}" berhasil disimpan permanen di Firestore.`,
      school: {
        schoolId,
        schoolName,
        hasCustomGeminiKey: false,
        hasCustomGroqKey: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: uid,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSchoolFirestore(rawSchoolId: string): Promise<string> {
  const schoolId = normalizeSchoolId(rawSchoolId);
  if (!schoolId || !SCHOOL_ID_PATTERN.test(schoolId)) {
    throw new Error("ID Sekolah tidak valid.");
  }
  const path = `schools/${schoolId}`;
  try {
    await deleteDoc(doc(db, "schools", schoolId));
    return `Sekolah "${schoolId}" berhasil dihapus dari Firestore.`;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Permanent Username/Password Staff Accounts (Firebase Auth + Firestore) ---

export async function listStaffAccountsFirestore(
  scopedSchoolId?: string
): Promise<LocalUserRecord[]> {
  const path = "staff_accounts";
  try {
    const cleanSchoolId = normalizeSchoolId(scopedSchoolId || "");
    const q = cleanSchoolId
      ? query(collection(db, path), where("schoolId", "==", cleanSchoolId), limit(200))
      : query(collection(db, path), orderBy("username", "asc"), limit(200));

    const snap = await getDocs(q);
    const items: LocalUserRecord[] = [];
    snap.forEach((d) => {
      const data = d.data() as {
        username?: string;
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
        username: data.username || d.id,
        nama: data.nama || "",
        role: parseRole(data.role),
        schoolId: typeof data.schoolId === "string" ? data.schoolId : "",
        schoolName: typeof data.schoolName === "string" ? data.schoolName : "",
        active: Boolean(data.active),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
        createdBy: data.createdBy || "",
      });
    });
    items.sort((a, b) => a.username.localeCompare(b.username));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createStaffAccountFirestore(params: {
  username: string;
  nama: string;
  password: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  active: boolean;
}): Promise<string> {
  const creatorUid = auth.currentUser?.uid;
  if (!creatorUid) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk ulang.");
  }

  const username = normalizeUsername(params.username);
  const nama = params.nama.trim().slice(0, MAX_NAMA_LENGTH);
  const schoolId = normalizeSchoolId(params.schoolId || "");
  const schoolName = (params.schoolName || "").trim().slice(0, MAX_SCHOOL_NAME_LENGTH);

  if (!USERNAME_PATTERN.test(username)) {
    throw new Error(
      "Username harus 3–40 karakter, diawali huruf/angka kecil, dan hanya berisi huruf kecil, angka, titik (.), strip (-), atau garis bawah (_)."
    );
  }
  if (!nama) {
    throw new Error("Nama lengkap dan gelar wajib diisi.");
  }
  if (params.password.length < MIN_PASSWORD_LENGTH) {
    throw new Error("Password minimal 6 karakter.");
  }
  if (schoolId && !SCHOOL_ID_PATTERN.test(schoolId)) {
    throw new Error("ID sekolah tidak valid.");
  }
  if (params.role === "admin_sekolah" && !schoolId) {
    throw new Error("Admin Sekolah wajib memilih sekolah terlebih dahulu.");
  }

  const path = `staff_accounts/${username}`;
  const ref = doc(db, "staff_accounts", username);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      throw new Error(`Username "${username}" sudah terdaftar. Gunakan username lain atau edit akun yang ada.`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("sudah terdaftar")) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }

  // Create Firebase Auth identity via isolated secondary app so Admin stays signed in
  const syntheticEmail = usernameToSyntheticEmail(username);
  const creatorAuth = getAuth(getCreatorApp());
  let newAuthUid = "";
  try {
    await setPersistence(creatorAuth, inMemoryPersistence);
    const cred = await createUserWithEmailAndPassword(creatorAuth, syntheticEmail, params.password);
    newAuthUid = cred.user.uid;
  } catch (error) {
    throw mapFirebaseAuthCreateError(error);
  } finally {
    await creatorAuth.signOut().catch(() => {});
  }

  try {
    const payload: Record<string, unknown> = {
      username,
      email: syntheticEmail,
      authUid: newAuthUid,
      nama,
      role: params.role,
      active: params.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: creatorUid,
    };
    if (schoolId) {
      payload.schoolId = schoolId;
      if (schoolName) payload.schoolName = schoolName;
    }
    await setDoc(ref, payload);
    return `Akun username "${username}" berhasil dibuat dan tersimpan permanen di Firebase.`;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStaffAccountFirestore(params: {
  username: string;
  nama: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  active: boolean;
}): Promise<string> {
  const username = normalizeUsername(params.username);
  const nama = params.nama.trim().slice(0, MAX_NAMA_LENGTH);
  const schoolId = normalizeSchoolId(params.schoolId || "");
  const schoolName = (params.schoolName || "").trim().slice(0, MAX_SCHOOL_NAME_LENGTH);

  if (!USERNAME_PATTERN.test(username)) {
    throw new Error("Username tidak valid.");
  }
  if (!nama) {
    throw new Error("Nama lengkap dan gelar wajib diisi.");
  }
  if (schoolId && !SCHOOL_ID_PATTERN.test(schoolId)) {
    throw new Error("ID sekolah tidak valid.");
  }
  if (params.role === "admin_sekolah" && !schoolId) {
    throw new Error("Admin Sekolah wajib memilih sekolah terlebih dahulu.");
  }

  const path = `staff_accounts/${username}`;
  try {
    const payload: Record<string, unknown> = {
      nama,
      role: params.role,
      schoolId,
      schoolName: schoolId ? schoolName : "",
      active: params.active,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, "staff_accounts", username), payload);
    return `Akun "${username}" berhasil diperbarui.`;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStaffAccountFirestore(rawUsername: string): Promise<string> {
  const username = normalizeUsername(rawUsername);
  if (!USERNAME_PATTERN.test(username)) {
    throw new Error("Username tidak valid.");
  }
  const path = `staff_accounts/${username}`;
  try {
    await deleteDoc(doc(db, "staff_accounts", username));
    return `Akses akun "${username}" berhasil dihapus dari Firestore.`;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function signInWithUsernameFirebase(
  rawUsername: string,
  password: string
): Promise<{ user: GoogleUserProfile; firebaseUser: User }> {
  const username = normalizeUsername(rawUsername);
  if (!USERNAME_PATTERN.test(username)) {
    const err = new Error("Username tidak valid.") as Error & { code?: string };
    err.code = "auth/user-not-found";
    throw err;
  }

  const syntheticEmail = usernameToSyntheticEmail(username);
  const cred = await signInWithEmailAndPassword(auth, syntheticEmail, password);
  const fbUser = cred.user;

  const path = `staff_accounts/${username}`;
  try {
    const snap = await getDoc(doc(db, "staff_accounts", username));
    if (!snap.exists()) {
      await auth.signOut().catch(() => {});
      throw new Error("Akun username ini telah dihapus oleh Admin Sekolah atau SuperAdmin.");
    }
    const data = snap.data() as {
      authUid?: string;
      active?: boolean;
      role?: string;
      nama?: string;
      schoolId?: string;
      schoolName?: string;
    };
    if (data.authUid && data.authUid !== fbUser.uid) {
      await auth.signOut().catch(() => {});
      throw new Error("Identitas akun tidak cocok. Hubungi Admin Sekolah Anda.");
    }
    if (!data.active) {
      await auth.signOut().catch(() => {});
      throw new Error("Akses akun Anda sedang dinonaktifkan oleh Admin Sekolah atau SuperAdmin.");
    }

    return {
      firebaseUser: fbUser,
      user: {
        uid: fbUser.uid,
        email: "",
        username,
        displayName: data.nama || username,
        photoURL: "",
        role: parseRole(data.role),
        schoolId: typeof data.schoolId === "string" ? data.schoolId.trim() : "",
        schoolName: typeof data.schoolName === "string" ? data.schoolName.trim() : "",
        provider: "local",
      },
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes("dinonaktifkan") ||
        error.message.includes("dihapus") ||
        error.message.includes("tidak cocok"))
    ) {
      throw error;
    }
    await auth.signOut().catch(() => {});
    handleFirestoreError(error, OperationType.GET, path);
  }
}
