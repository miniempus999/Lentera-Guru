import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from "firebase/auth";
import {
  doc,
  type Firestore,
  getDoc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { UserRole } from "../types";

export const SCOPES = ["https://www.googleapis.com/auth/drive.file"];
export const BOOTSTRAP_SUPER_ADMIN_EMAILS = [
  "miniempus00@gmail.com",
  "miniempus@gmail.com",
] as const;
export const SUPER_ADMIN_SCHOOL_ID = "sdn-sukomoro-1";
export const SUPER_ADMIN_SCHOOL_NAME = "SDN SUKOMORO 1";

export const GOOGLE_AUTH_AUDIENCE_URL = `https://console.cloud.google.com/auth/audience?project=${encodeURIComponent(
  firebaseConfig.projectId
)}`;

export function isBootstrapSuperAdminEmail(email: string): boolean {
  return (BOOTSTRAP_SUPER_ADMIN_EMAILS as readonly string[]).includes(
    email.trim().toLowerCase()
  );
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: "select_account" });

let isSigningIn = false;
// Google Drive access token is kept strictly in memory (never localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    if (code === "permission-denied") {
      // Expected when unauthenticated; confirms Firestore backend is reachable.
      return;
    }
    if (code === "not-found" || code === "invalid-argument") {
      console.error("Konfigurasi database Firebase tidak valid:", error);
      return;
    }
    if (
      error instanceof Error &&
      (error.message.includes("the client is offline") || code === "unavailable")
    ) {
      console.warn(
        "Koneksi ke Cloud Firestore sementara tidak tersedia. Aplikasi akan mencoba ulang otomatis saat jaringan kembali stabil."
      );
    }
  }
}
void testConnection();

export function initGoogleAuth(
  onAuthSuccess: (user: User, accessToken: string) => void,
  onAuthFailure: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        onAuthSuccess(user, "");
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure();
    }
  });
}

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  accessToken: string;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Gagal memperoleh akses Google Drive. Silakan coba masuk kembali.");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function getFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  if (!auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export interface AccessCheckResult {
  allowed: boolean;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  displayName: string;
  username?: string;
  provider?: "google" | "local";
  reason?: string;
}

const STAFF_SYNTHETIC_SUFFIX = "@guru.lentera.local";
const STAFF_USERNAME_RE = /^[a-z0-9][a-z0-9._\-]{2,39}$/;

export async function checkUserAccess(user: User): Promise<AccessCheckResult> {
  const email = (user.email || "").trim().toLowerCase();
  if (!email) {
    return {
      allowed: false,
      role: "guru",
      displayName: user.displayName || "",
      reason: "Akun tidak memiliki identitas login yang valid.",
    };
  }

  // Firebase Auth Email/Password username account (mapped to @guru.lentera.local)
  if (email.endsWith(STAFF_SYNTHETIC_SUFFIX)) {
    const username = email.slice(0, -STAFF_SYNTHETIC_SUFFIX.length);
    if (!STAFF_USERNAME_RE.test(username)) {
      return {
        allowed: false,
        role: "guru",
        displayName: user.displayName || "",
        reason: "Format akun username tidak valid.",
      };
    }
    const staffPath = `staff_accounts/${username}`;
    try {
      const snap = await getDoc(doc(db, "staff_accounts", username));
      if (!snap.exists()) {
        return {
          allowed: false,
          role: "guru",
          displayName: username,
          reason: "Akun username ini telah dihapus oleh Admin Sekolah atau SuperAdmin.",
        };
      }
      const data = snap.data() as {
        authUid?: string;
        active?: boolean;
        role?: string;
        schoolId?: string;
        schoolName?: string;
        nama?: string;
      };
      if (data.authUid && data.authUid !== user.uid) {
        return {
          allowed: false,
          role: "guru",
          displayName: username,
          reason: "Identitas akun tidak cocok. Hubungi Admin Sekolah Anda.",
        };
      }
      if (!data.active) {
        return {
          allowed: false,
          role: "guru",
          displayName: data.nama || username,
          reason: "Akses akun Anda sedang dinonaktifkan oleh Admin Sekolah atau SuperAdmin.",
        };
      }
      const role: UserRole =
        data.role === "superadmin"
          ? "superadmin"
          : data.role === "admin_sekolah"
            ? "admin_sekolah"
            : data.role === "kepsek"
              ? "kepsek"
              : "guru";
      return {
        allowed: true,
        role,
        schoolId: typeof data.schoolId === "string" ? data.schoolId.trim() : undefined,
        schoolName: typeof data.schoolName === "string" ? data.schoolName.trim() : undefined,
        displayName: data.nama || username,
        username,
        provider: "local",
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, staffPath);
    }
  }

  if (!user.emailVerified) {
    return {
      allowed: false,
      role: "guru",
      displayName: user.displayName || "",
      reason: "Email Google Anda belum terverifikasi.",
    };
  }

  if (isBootstrapSuperAdminEmail(email)) {
    return {
      allowed: true,
      role: "superadmin",
      schoolId: SUPER_ADMIN_SCHOOL_ID,
      schoolName: SUPER_ADMIN_SCHOOL_NAME,
      displayName: user.displayName || "SuperAdmin",
      provider: "google",
    };
  }

  const path = `allowed_users/${email}`;
  try {
    const snap = await getDoc(doc(db, "allowed_users", email));
    if (!snap.exists()) {
      return {
        allowed: false,
        role: "guru",
        displayName: user.displayName || "",
        reason:
          "Email Google Anda belum terdaftar. Hubungi SuperAdmin atau Admin Sekolah Anda untuk mendapatkan akses.",
      };
    }

    const data = snap.data() as {
      active?: boolean;
      role?: string;
      schoolId?: string;
      schoolName?: string;
      nama?: string;
    };

    if (!data.active) {
      return {
        allowed: false,
        role: "guru",
        displayName: user.displayName || "",
        reason: "Akses akun Anda sedang dinonaktifkan oleh SuperAdmin atau Admin Sekolah.",
      };
    }

    const role: UserRole =
      data.role === "superadmin"
        ? "superadmin"
        : data.role === "admin_sekolah"
          ? "admin_sekolah"
          : data.role === "kepsek"
            ? "kepsek"
            : "guru";

    return {
      allowed: true,
      role,
      schoolId: typeof data.schoolId === "string" ? data.schoolId.trim() : undefined,
      schoolName: typeof data.schoolName === "string" ? data.schoolName.trim() : undefined,
      displayName: data.nama || user.displayName || email,
      provider: "google",
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function getCachedAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedAccessToken(): void {
  cachedAccessToken = null;
}

export async function signOutGoogle(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
