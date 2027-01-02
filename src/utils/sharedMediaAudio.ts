export type SharedMediaAudioKind = "video" | "glb";

export interface SharedMediaAudioRecord {
  audioKey: string;
  kind: SharedMediaAudioKind;
  title: string;
  voice: string;
  text: string;
  mimeType: string;
  durationSec: number;
  updatedAt?: string;
  blobUrl: string;
}

const MAX_KEY_LEN = 120;

function slugifyPart(raw: string, maxLen: number): string {
  return (raw || "")
    .toLowerCase()
    .replace(/\.mp4$|\.webm$|\.mov$|\.glb$/i, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, maxLen);
}

/** Simple deterministic hash (djb2) so long titles/filenames always stay inside 128 chars */
function shortHash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

export function makeVideoAudioKey(cabor: string, fileName: string, title: string): string {
  const c = slugifyPart(cabor || "pjok", 20) || "pjok";
  const base = slugifyPart(fileName || title, 64) || "video";
  const h = shortHash(`${c}|${fileName || ""}|${title || ""}`);
  return `vid_${c}_${base}_${h}`.slice(0, MAX_KEY_LEN);
}

export function makeGlbAudioKey(modelId: string, partKey: string): string {
  const idPart = slugifyPart(modelId || "model", 64) || "model";
  const pPart = slugifyPart(partKey || "overview", 32) || "overview";
  const h = shortHash(`${modelId}|${partKey}`);
  return `glb_${idPart}_${pPart}_${h}`.slice(0, MAX_KEY_LEN);
}

/** Matches server.ts normalization so exact-match comparisons never drift on whitespace or markdown chars. */
export function normalizeSharedNarrationText(raw: string): string {
  return (raw || "")
    .replace(/[*#_`~]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2400);
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType || "audio/mpeg" }));
}

const memoryCache = new Map<string, SharedMediaAudioRecord | null>();
const inFlightCache = new Map<string, Promise<SharedMediaAudioRecord | null>>();

export function getCachedSharedMediaAudio(audioKey: string): SharedMediaAudioRecord | null | undefined {
  return memoryCache.get(audioKey);
}

export function invalidateSharedMediaAudio(audioKey: string): void {
  const existing = memoryCache.get(audioKey);
  if (existing?.blobUrl) {
    try {
      URL.revokeObjectURL(existing.blobUrl);
    } catch {
      // ignore
    }
  }
  memoryCache.delete(audioKey);
}

/**
 * Fetches a shared permanent MP3 narration saved by SuperAdmin.
 * Results (including negative hits) are cached in memory for instant zero-delay replay.
 */
export async function fetchSharedMediaAudio(
  audioKey: string,
  getAuthToken?: () => Promise<string | null>,
  forceRefresh = false
): Promise<SharedMediaAudioRecord | null> {
  if (!audioKey || !getAuthToken) return null;
  if (!forceRefresh && memoryCache.has(audioKey)) {
    return memoryCache.get(audioKey) ?? null;
  }
  if (!forceRefresh && inFlightCache.has(audioKey)) {
    return inFlightCache.get(audioKey) ?? null;
  }

  const task = (async (): Promise<SharedMediaAudioRecord | null> => {
    try {
      const token = await getAuthToken();
      if (!token) return null;
      const res = await fetch(`/api/media-audio?key=${encodeURIComponent(audioKey)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        found?: boolean;
        audio?: {
          audioKey: string;
          kind: SharedMediaAudioKind;
          title: string;
          voice: string;
          text: string;
          mimeType: string;
          durationSec: number;
          audioBase64: string;
          updatedAt?: string;
        };
      } | null;

      if (!data?.ok || !data.found || !data.audio?.audioBase64) {
        memoryCache.set(audioKey, null);
        return null;
      }

      const prev = memoryCache.get(audioKey);
      if (prev?.blobUrl) {
        try {
          URL.revokeObjectURL(prev.blobUrl);
        } catch {
          // ignore
        }
      }

      const record: SharedMediaAudioRecord = {
        audioKey: data.audio.audioKey,
        kind: data.audio.kind,
        title: data.audio.title,
        voice: data.audio.voice,
        text: data.audio.text,
        mimeType: data.audio.mimeType || "audio/mpeg",
        durationSec: Number(data.audio.durationSec) || 0,
        updatedAt: data.audio.updatedAt,
        blobUrl: base64ToBlobUrl(data.audio.audioBase64, data.audio.mimeType || "audio/mpeg"),
      };
      if (memoryCache.size > 60) {
        const oldestKey = memoryCache.keys().next().value;
        if (oldestKey) invalidateSharedMediaAudio(oldestKey);
      }
      memoryCache.set(audioKey, record);
      return record;
    } catch {
      return null;
    } finally {
      inFlightCache.delete(audioKey);
    }
  })();

  inFlightCache.set(audioKey, task);
  return task;
}

/**
 * SuperAdmin only: generates a compressed MP3 from the exact narration text on the server,
 * stores it permanently in Firestore (shared_media_audio), and returns a ready blob URL.
 */
export async function generateAndSaveSharedMediaAudio(
  params: {
    audioKey: string;
    kind: SharedMediaAudioKind;
    title: string;
    text: string;
    voice: string;
  },
  getAuthToken: () => Promise<string | null>
): Promise<{ savedToCloud: boolean; audio: SharedMediaAudioRecord }> {
  const token = await getAuthToken();
  if (!token) {
    throw new Error("Sesi login tidak ditemukan. Silakan masuk ulang.");
  }
  const res = await fetch("/api/admin/media-audio/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => null)) as {
    ok?: boolean;
    savedToCloud?: boolean;
    error?: string;
    audio?: {
      audioKey: string;
      kind: SharedMediaAudioKind;
      title: string;
      voice: string;
      text: string;
      mimeType: string;
      durationSec: number;
      audioBase64: string;
      updatedAt?: string;
    };
  } | null;

  if (!res.ok || !data?.ok || !data.audio?.audioBase64) {
    throw new Error(data?.error || "Gagal membuat dan menyimpan audio MP3.");
  }

  invalidateSharedMediaAudio(params.audioKey);
  const record: SharedMediaAudioRecord = {
    audioKey: data.audio.audioKey,
    kind: data.audio.kind,
    title: data.audio.title,
    voice: data.audio.voice,
    text: data.audio.text,
    mimeType: data.audio.mimeType || "audio/mpeg",
    durationSec: Number(data.audio.durationSec) || 0,
    updatedAt: data.audio.updatedAt,
    blobUrl: base64ToBlobUrl(data.audio.audioBase64, data.audio.mimeType || "audio/mpeg"),
  };
  memoryCache.set(params.audioKey, record);
  return { savedToCloud: Boolean(data.savedToCloud), audio: record };
}
