import { GoogleUserProfile, LocalUserRecord, UserRole } from "../types";

export async function loginWithUsernamePassword(
  username: string,
  password: string
): Promise<{ token: string; user: GoogleUserProfile }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
      role: data.user.role === "superadmin" ? "superadmin" : "guru",
      provider: "local",
    },
  };
}

export async function logoutLocalSession(token: string): Promise<void> {
  if (!token) return;
  await fetch("/api/auth/logout", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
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
