import type { SportId } from "../pjok2/types/pjok";
import type { ModelPartInfo } from "./glbGlossary";

export type PjokCaborId = "bola_voli" | "sepak_bola" | "bola_basket" | "bulu_tangkis";
export type PjokMediaKind = "glb" | "mp4";
export type PjokMediaSource = "upload_server" | "upload_local" | "link";

export interface PjokCaborMeta {
  id: PjokCaborId;
  sportId: SportId;
  label: string;
  tagline: string;
  accentBarCls: string;
  accentTextCls: string;
  activeBorderCls: string;
  activeBgCls: string;
}

export const PJOK_CABOR_LIST: PjokCaborMeta[] = [
  {
    id: "bola_voli",
    sportId: "bola_voli",
    label: "Bola Voli",
    tagline: "Model 3D (.glb) & video (.mp4) teknik passing, servis, smash, dan blocking.",
    accentBarCls: "bg-sky-400",
    accentTextCls: "text-sky-300",
    activeBorderCls: "border-sky-400/70",
    activeBgCls: "bg-sky-400/12",
  },
  {
    id: "sepak_bola",
    sportId: "sepak_bola",
    label: "Sepak Bola",
    tagline: "Model 3D (.glb) & video (.mp4) passing kaki dalam, dribbling, shooting, dan kiper.",
    accentBarCls: "bg-emerald-400",
    accentTextCls: "text-emerald-300",
    activeBorderCls: "border-emerald-400/70",
    activeBgCls: "bg-emerald-400/12",
  },
  {
    id: "bola_basket",
    sportId: "bola_basket",
    label: "Bola Basket",
    tagline: "Model 3D (.glb) & video (.mp4) chest pass, bounce pass, dribble, shooting, dan lay-up.",
    accentBarCls: "bg-orange-400",
    accentTextCls: "text-orange-300",
    activeBorderCls: "border-orange-400/70",
    activeBgCls: "bg-orange-400/12",
  },
  {
    id: "bulu_tangkis",
    sportId: "bulu_tangkis",
    label: "Bulu Tangkis",
    tagline: "Model 3D (.glb) & video (.mp4) teknik servis panjang, servis pendek, lob, dan smash.",
    accentBarCls: "bg-violet-400",
    accentTextCls: "text-violet-300",
    activeBorderCls: "border-violet-400/70",
    activeBgCls: "bg-violet-400/12",
  },
];

export interface PjokCaborMediaItem {
  id: string;
  cabor: PjokCaborId;
  kind: PjokMediaKind;
  source: PjokMediaSource;
  title: string;
  description: string;
  fileName: string;
  /** Server URL (/models/...), direct external URL, or empty when stored in IndexedDB */
  url: string;
  sizeBytes?: number;
  createdAt: string;
  topic?: string;
  kelasList?: number[];
  funFact?: string;
  parts?: ModelPartInfo[];
  /** True when discovered automatically from /api/models (public/models/) */
  autoSynced?: boolean;
}

const META_STORAGE_KEY = "lentera_pjok_cabor_media_v1";
const HIDDEN_SERVER_KEY = "lentera_pjok_hidden_server_models_v1";
const IDB_NAME = "lentera_pjok_media_db";
const IDB_VERSION = 1;
const IDB_STORE = "blobs";

export function detectPjokCaborFromText(text: string): PjokCaborId | null {
  const lower = text.toLowerCase();
  if (
    /\bbasket\b|basketball|drib(?:el|ble)|lay.?up|chest.?pass|bounce.?pass|overhead.?pass|shooting.?basket|slam.?dunk/.test(
      lower
    )
  ) {
    return "bola_basket";
  }
  if (/badminton|bulu.?tangkis|\blob\b|raket|servis.?(panjang|pendek)/.test(lower)) {
    return "bulu_tangkis";
  }
  if (
    /\bvoli\b|volley|volleyball|spike|passing.?(bawah|atas)|servis.?(atas|bawah)|blocking.?voli/.test(
      lower
    )
  ) {
    return "bola_voli";
  }
  if (
    /sepak.?bola|bola.?sepak|soccer|football|futsal|kiper|goalkeep|penalti|sundul|heading|tendang.?bola|menghentikan.?bola|mengoper.?bola/.test(
      lower
    )
  ) {
    return "sepak_bola";
  }
  return null;
}

export function loadHiddenServerModelNames(): string[] {
  try {
    const raw = window.localStorage.getItem(HIDDEN_SERVER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export function saveHiddenServerModelNames(names: string[]): void {
  try {
    window.localStorage.setItem(HIDDEN_SERVER_KEY, JSON.stringify(names));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function loadPjokCaborMedia(): PjokCaborMediaItem[] {
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PjokCaborMediaItem[]) : [];
  } catch {
    return [];
  }
}

export function savePjokCaborMedia(items: PjokCaborMediaItem[]): void {
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors safely
  }
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Gagal membuka penyimpanan lokal."));
  });
}

export async function putLocalMediaBlob(id: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Gagal menyimpan file media."));
    });
  } finally {
    db.close();
  }
}

export async function getLocalMediaBlob(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error || new Error("Gagal membaca file media."));
    });
  } finally {
    db.close();
  }
}

export async function deleteLocalMediaBlob(id: string): Promise<void> {
  try {
    const db = await openMediaDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  } catch {
    // Ignore cleanup errors
  }
}

export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      const v = parsed.searchParams.get("v");
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === "embed" || p === "shorts");
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[A-Za-z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/models/") || trimmed.startsWith("/assets/") || trimmed.startsWith("blob:")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatMediaBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
