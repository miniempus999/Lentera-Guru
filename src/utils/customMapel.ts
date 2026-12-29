import { SD_MAPEL_LIST } from "../constants";

const CUSTOM_MAPELS_STORAGE_KEY = "lentera_custom_mapels_v1";
const CUSTOM_MAPELS_EVENT = "lentera:custom-mapels-changed";

export const BASE_SD_MAPELS: string[] = SD_MAPEL_LIST.filter(
  (m) => m !== "Muatan Lokal / Lainnya"
);

export const SUGGESTED_CUSTOM_MAPELS: string[] = [
  "Bahasa Jawa",
  "Bahasa Sunda",
  "Bahasa Arab",
  "TIK / Informatika",
  "Baca Tulis Al-Qur'an (BTQ)",
  "Akidah Akhlak",
  "Fikih",
  "SKI",
  "Prakarya",
  "PLBJ",
];

export function normalizeMapelName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 60);
}

export function loadCustomMapels(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_MAPELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set(BASE_SD_MAPELS.map((m) => m.toLowerCase()));
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string") continue;
      const clean = normalizeMapelName(item);
      if (!clean || clean.length < 2) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
    }
    return out;
  } catch {
    return [];
  }
}

function saveCustomMapels(list: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_MAPELS_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(CUSTOM_MAPELS_EVENT));
  } catch {
    // ignore storage quota issues cleanly
  }
}

export function addCustomMapel(rawName: string): {
  ok: boolean;
  name?: string;
  list: string[];
  error?: string;
} {
  const clean = normalizeMapelName(rawName);
  if (clean.length < 2) {
    return {
      ok: false,
      list: loadCustomMapels(),
      error: "Nama mata pelajaran minimal 2 huruf.",
    };
  }
  const existingBase = BASE_SD_MAPELS.find((m) => m.toLowerCase() === clean.toLowerCase());
  if (existingBase) {
    return {
      ok: true,
      name: existingBase,
      list: loadCustomMapels(),
    };
  }
  const current = loadCustomMapels();
  const existingCustom = current.find((m) => m.toLowerCase() === clean.toLowerCase());
  if (existingCustom) {
    return {
      ok: true,
      name: existingCustom,
      list: current,
    };
  }
  const next = [...current, clean];
  saveCustomMapels(next);
  return { ok: true, name: clean, list: next };
}

export function removeCustomMapel(name: string): string[] {
  const target = name.trim().toLowerCase();
  const next = loadCustomMapels().filter((m) => m.toLowerCase() !== target);
  saveCustomMapels(next);
  return next;
}

export function getAllMapelNames(extraNames: string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of [...BASE_SD_MAPELS, ...loadCustomMapels(), ...extraNames]) {
    const clean = normalizeMapelName(name);
    if (!clean || clean === "Muatan Lokal / Lainnya") continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

export function subscribeCustomMapels(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === CUSTOM_MAPELS_STORAGE_KEY) listener();
  };
  const onCustom = () => listener();
  window.addEventListener("storage", onStorage);
  window.addEventListener(CUSTOM_MAPELS_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CUSTOM_MAPELS_EVENT, onCustom);
  };
}
