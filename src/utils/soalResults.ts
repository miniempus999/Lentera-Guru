import { SoalAttemptRecord } from "../types";

export async function listSoalResults(authToken: string): Promise<SoalAttemptRecord[]> {
  const res = await fetch("/api/soal-results", {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memuat rekap nilai.");
  }
  return (data.results || []) as SoalAttemptRecord[];
}

export async function saveSoalResult(
  authToken: string,
  payload: Omit<SoalAttemptRecord, "id" | "submittedAt" | "createdBy">
): Promise<{ message: string; result: SoalAttemptRecord }> {
  const res = await fetch("/api/soal-results", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyimpan nilai ke rekap.");
  }
  return {
    message: String(data.message || "Nilai berhasil disimpan."),
    result: data.result as SoalAttemptRecord,
  };
}

export async function deleteSoalResult(authToken: string, id: number): Promise<string> {
  const res = await fetch(`/api/soal-results/${encodeURIComponent(String(id))}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menghapus catatan nilai.");
  }
  return String(data.message || "Catatan nilai dihapus.");
}
