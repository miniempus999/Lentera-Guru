import {
  CbtExamPacket,
  CbtLiveSession,
  CbtSettings,
  SoalExamType,
  SoalQuestion,
  StudentCbtActivePayload,
  StudentCbtSubmitResult,
  StudentRecord,
} from "../types";

export function getStudentPortalUrl(): string {
  if (typeof window === "undefined") return "/?siswa=1";
  return `${window.location.origin}/?siswa=1`;
}

export interface CbtPacketSnapshotPayload {
  questions?: SoalQuestion[];
  schoolName?: string;
  mapel?: string;
  kelas?: number;
  fase?: "A" | "B" | "C";
  examType?: SoalExamType;
}

export async function getCbtSettings(authToken: string): Promise<CbtSettings> {
  const res = await fetch("/api/cbt/settings", {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat pengaturan CBT.");
  }
  return data.settings as CbtSettings;
}

export async function saveCbtSettings(
  authToken: string,
  payload: Partial<
    Pick<
      CbtSettings,
      | "examTitle"
      | "supervisorPin"
      | "autoRotateMinutes"
      | "showScoreAfterSubmit"
      | "showReviewAfterSubmit"
      | "shuffleQuestions"
      | "shuffleOptions"
      | "antiCheatEnabled"
    >
  >
): Promise<{ message: string; settings: CbtSettings }> {
  const res = await fetch("/api/cbt/settings", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyimpan pengaturan CBT.");
  }
  return {
    message: String(data.message || "Pengaturan CBT disimpan."),
    settings: data.settings as CbtSettings,
  };
}

export async function rotateCbtToken(authToken: string): Promise<CbtSettings> {
  const res = await fetch("/api/cbt/settings/rotate-token", {
    method: "POST",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal membuat token baru.");
  }
  return data.settings as CbtSettings;
}

export async function listCbtPackets(authToken: string): Promise<CbtExamPacket[]> {
  const res = await fetch("/api/cbt/packets", {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat daftar paket ujian.");
  }
  return (data.packets || []) as CbtExamPacket[];
}

export async function saveCbtPacket(
  authToken: string,
  payload: {
    title: string;
    durationMinutes: number;
    packageIds: number[];
    packageLabels: string[];
  } & CbtPacketSnapshotPayload
): Promise<{ message: string; packet: CbtExamPacket }> {
  const res = await fetch("/api/cbt/packets", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyimpan paket ujian.");
  }
  return {
    message: String(data.message || "Paket ujian tersimpan."),
    packet: data.packet as CbtExamPacket,
  };
}

export async function syncCbtPacketSnapshot(
  authToken: string,
  id: number,
  snapshot: CbtPacketSnapshotPayload
): Promise<{ message: string; packet: CbtExamPacket }> {
  const res = await fetch(`/api/cbt/packets/${encodeURIComponent(String(id))}/snapshot`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(snapshot),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyinkronkan soal ke server.");
  }
  return {
    message: String(data.message || "Soal paket ujian berhasil disinkronkan."),
    packet: data.packet as CbtExamPacket,
  };
}

export async function activateCbtPacket(
  authToken: string,
  id: number
): Promise<{ message: string; packets: CbtExamPacket[] }> {
  const res = await fetch(`/api/cbt/packets/${encodeURIComponent(String(id))}/activate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal mengaktifkan paket ujian.");
  }
  return {
    message: String(data.message || "Paket ujian diaktifkan."),
    packets: (data.packets || []) as CbtExamPacket[],
  };
}

export async function deleteCbtPacket(authToken: string, id: number): Promise<string> {
  const res = await fetch(`/api/cbt/packets/${encodeURIComponent(String(id))}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menghapus paket ujian.");
  }
  return String(data.message || "Paket ujian dihapus.");
}

export async function listCbtLive(authToken: string): Promise<CbtLiveSession[]> {
  const res = await fetch("/api/cbt/live", {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat pantauan ujian.");
  }
  return (data.sessions || []) as CbtLiveSession[];
}

export async function resetCbtLiveSession(authToken: string, id: string): Promise<string> {
  const res = await fetch(`/api/cbt/live/reset/${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal membuka kunci peserta.");
  }
  return String(data.message || "Sesi peserta dibuka kembali.");
}

export async function deleteCbtLiveSession(authToken: string, id: string): Promise<string> {
  const res = await fetch(`/api/cbt/live/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menghapus baris pantauan.");
  }
  return String(data.message || "Data pantauan dihapus.");
}

// --- Student Portal CBT APIs (isolated pa_stu_ tokens) ---
export async function studentLoginWithToken(
  username: string,
  password: string,
  examToken: string
): Promise<{ token: string; student: StudentRecord }> {
  const res = await fetch("/api/student-auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: username.trim().toLowerCase(),
      password,
      examToken: examToken.trim().toUpperCase(),
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal masuk ke portal ujian siswa.");
  }
  return {
    token: String(data.token),
    student: data.student as StudentRecord,
  };
}

export async function studentLogout(stuToken: string): Promise<void> {
  try {
    await fetch("/api/student-auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${stuToken}` },
    });
  } catch {
    // Ignore logout network errors
  }
}

export async function fetchStudentActiveExam(
  stuToken: string
): Promise<StudentCbtActivePayload> {
  const res = await fetch("/api/student-cbt/active", {
    headers: { Authorization: `Bearer ${stuToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat paket ujian aktif.");
  }
  return {
    packet: data.packet,
    rules: data.rules,
    session: data.session,
  } as StudentCbtActivePayload;
}

export async function sendStudentHeartbeat(
  stuToken: string,
  payload: {
    packetId: number;
    answeredCount: number;
    tabSwitchCount: number;
    lockEvent?: boolean;
  }
): Promise<{
  status: "mengerjakan" | "terkunci" | "selesai";
  remoteUnlocked: boolean;
  tabSwitchCount: number;
}> {
  const res = await fetch("/api/student-cbt/heartbeat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${stuToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memperbarui status ujian.");
  }
  return {
    status: data.status,
    remoteUnlocked: Boolean(data.remoteUnlocked),
    tabSwitchCount: Number(data.tabSwitchCount || 0),
  };
}

export async function unlockStudentExamWithPin(
  stuToken: string,
  packetId: number,
  pin: string
): Promise<boolean> {
  const res = await fetch("/api/student-cbt/unlock", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${stuToken}`,
    },
    body: JSON.stringify({ packetId, pin }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Kode PIN pengawas tidak sesuai.");
  }
  return true;
}

export async function submitStudentExam(
  stuToken: string,
  packetId: number,
  answers: Record<number, number | number[] | string>
): Promise<StudentCbtSubmitResult> {
  const res = await fetch("/api/student-cbt/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${stuToken}`,
    },
    body: JSON.stringify({ packetId, answers }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal mengirim jawaban ujian.");
  }
  return data as StudentCbtSubmitResult;
}
