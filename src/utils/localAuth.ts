import { GoogleUserProfile, LocalUserRecord, SchoolRecord, UserRole } from "../types";

function parseRole(raw: unknown): UserRole {
  if (raw === "superadmin") return "superadmin";
  if (raw === "admin_sekolah") return "admin_sekolah";
  if (raw === "kepsek") return "kepsek";
  return "guru";
}

export async function loginWithUsernamePassword(
  username: string,
  password: string
): Promise<{ token: string; user: GoogleUserProfile }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "fetch",
    },
    body: JSON.stringify({ username: username.trim(), password }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal masuk dengan username dan password.");
  }
  return {
    token: String(data.token),
    user: {
      uid: String(data.user.uid),
      email: "",
      username: String(data.user.username),
      displayName: String(data.user.displayName || data.user.username),
      photoURL: "",
      role: parseRole(data.user.role),
      schoolId: typeof data.user.schoolId === "string" ? data.user.schoolId : undefined,
      schoolName: typeof data.user.schoolName === "string" ? data.user.schoolName : undefined,
      provider: "local",
    },
  };
}

export async function restoreLocalSession(): Promise<{
  token: string;
  user: GoogleUserProfile;
} | null> {
  try {
    const res = await fetch("/api/auth/me", {
      method: "GET",
      credentials: "include",
      headers: { "X-Requested-With": "fetch" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.ok || !data.token || !data.user) return null;
    return {
      token: String(data.token),
      user: {
        uid: String(data.user.uid),
        email: "",
        username: String(data.user.username),
        displayName: String(data.user.displayName || data.user.username),
        photoURL: "",
        role: parseRole(data.user.role),
        schoolId: typeof data.user.schoolId === "string" ? data.user.schoolId : undefined,
        schoolName: typeof data.user.schoolName === "string" ? data.user.schoolName : undefined,
        provider: "local",
      },
    };
  } catch {
    return null;
  }
}

export async function logoutLocalSession(token: string): Promise<void> {
  const headers: Record<string, string> = { "X-Requested-With": "fetch" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "include",
    headers,
  }).catch(() => {});
}

export async function listSchools(authToken: string): Promise<SchoolRecord[]> {
  const res = await fetch("/api/admin/schools", {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat daftar sekolah.");
  }
  return (data.schools || []) as SchoolRecord[];
}

export async function upsertSchool(
  authToken: string,
  payload: { schoolId: string; schoolName: string }
): Promise<{ message: string; school: SchoolRecord }> {
  const res = await fetch("/api/admin/schools", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyimpan data sekolah.");
  }
  return {
    message: data.message || "Sekolah berhasil disimpan.",
    school: data.school as SchoolRecord,
  };
}

export async function deleteSchool(authToken: string, schoolId: string): Promise<string> {
  const res = await fetch(`/api/admin/schools/${encodeURIComponent(schoolId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menghapus data sekolah.");
  }
  return data.message || "Sekolah berhasil dihapus.";
}

export async function listLocalUsers(authToken: string): Promise<LocalUserRecord[]> {
  const res = await fetch("/api/admin/local-users", {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat daftar akun username.");
  }
  return (data.users || []) as LocalUserRecord[];
}

export async function upsertLocalUser(
  authToken: string,
  payload: {
    username: string;
    nama: string;
    password: string;
    role: UserRole;
    schoolId?: string;
    schoolName?: string;
    active: boolean;
  }
): Promise<string> {
  const res = await fetch("/api/admin/local-users", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyimpan akun username.");
  }
  return data.message || "Akun berhasil disimpan.";
}

export async function deleteLocalUser(authToken: string, username: string): Promise<string> {
  const res = await fetch(`/api/admin/local-users/${encodeURIComponent(username)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menghapus akun username.");
  }
  return data.message || "Akun berhasil dihapus.";
}
