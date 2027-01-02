import JSZip from "jszip";
import { sanitizeFileName } from "./sanitize";

export interface ZipEntryItem {
  /** Subfolder path segments (e.g. ["Modul Ajar", "Kelas 4"]) */
  folders: string[];
  /** File name with extension (e.g. "Modul_Ajar_IPAS.doc") */
  fileName: string;
  /** File contents (string for HTML/text or binary Uint8Array/ArrayBuffer) */
  content: string | Uint8Array | ArrayBuffer;
}

function cleanSegment(raw: string, fallback: string): string {
  const cleaned = String(raw || "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 70);
  if (!cleaned || cleaned === "." || cleaned === "..") return fallback;
  return cleaned;
}

function ensureUniquePath(fullPath: string, used: Set<string>): string {
  if (!used.has(fullPath.toLowerCase())) {
    used.add(fullPath.toLowerCase());
    return fullPath;
  }
  const dotIdx = fullPath.lastIndexOf(".");
  const base = dotIdx > 0 ? fullPath.slice(0, dotIdx) : fullPath;
  const ext = dotIdx > 0 ? fullPath.slice(dotIdx) : "";
  let n = 2;
  while (used.has(`${base}_${n}${ext}`.toLowerCase())) {
    n++;
  }
  const unique = `${base}_${n}${ext}`;
  used.add(unique.toLowerCase());
  return unique;
}

/**
 * Generates and downloads a .zip archive containing neatly organized subfolders.
 * Users can simply extract it in their Downloads folder to get ready-made folders.
 */
export async function downloadStructuredZip(
  zipBaseName: string,
  entries: ZipEntryItem[]
): Promise<number> {
  if (!entries.length) return 0;

  const zip = new JSZip();
  const usedPaths = new Set<string>();

  for (const item of entries) {
    const safeFolders = item.folders
      .map((f) => cleanSegment(f, ""))
      .filter(Boolean)
      .slice(0, 4);
    const safeFile = cleanSegment(item.fileName, "Dokumen.doc");
    const rawPath = [...safeFolders, safeFile].join("/");
    const uniquePath = ensureUniquePath(rawPath, usedPaths);
    zip.file(uniquePath, item.content);
  }

  const blob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${sanitizeFileName(zipBaseName) || "Lentera_Guru_Arsip"}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return entries.length;
}
