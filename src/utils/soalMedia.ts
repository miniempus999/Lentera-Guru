import { SoalMediaItem } from "../types";
import { safeHttpsUrl, safeImageDataUrl } from "./sanitize";

/**
 * Strictly validate an external web link (https/http only).
 */
export function safeExternalLink(raw: string | undefined | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Strictly validate an image source: either safe base64 PNG/JPEG/WebP/GIF data URL or https URL.
 */
export function safeMediaImageSrc(raw: string | undefined | null): string {
  if (!raw || typeof raw !== "string") return "";
  const dataUrl = safeImageDataUrl(raw);
  if (dataUrl) return dataUrl;
  return safeHttpsUrl(raw);
}

/**
 * Extract strict 11-character YouTube video ID from common YouTube URL formats
 * (watch, youtu.be, shorts, embed).
 */
export function extractYouTubeId(raw: string | undefined | null): string {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
    let candidate = "";
    if (host === "youtu.be") {
      candidate = parsed.pathname.slice(1).split("/")[0] || "";
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (parsed.pathname === "/watch") {
        candidate = parsed.searchParams.get("v") || "";
      } else if (parsed.pathname.startsWith("/shorts/")) {
        candidate = parsed.pathname.slice("/shorts/".length).split("/")[0] || "";
      } else if (parsed.pathname.startsWith("/embed/")) {
        candidate = parsed.pathname.slice("/embed/".length).split("/")[0] || "";
      } else if (parsed.pathname.startsWith("/live/")) {
        candidate = parsed.pathname.slice("/live/".length).split("/")[0] || "";
      }
    }
    return /^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : "";
  } catch {
    return "";
  }
}

export function getYouTubeEmbedUrl(youtubeId: string | undefined | null): string {
  if (!youtubeId || !/^[A-Za-z0-9_-]{11}$/.test(youtubeId)) return "";
  return `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`;
}

export function getMediaSafeHref(item: SoalMediaItem): string {
  if (item.kind === "video" && item.youtubeId && /^[A-Za-z0-9_-]{11}$/.test(item.youtubeId)) {
    return `https://www.youtube.com/watch?v=${item.youtubeId}`;
  }
  if (item.kind === "image") {
    return safeHttpsUrl(item.url);
  }
  return safeExternalLink(item.url);
}

/**
 * Compress an uploaded image file on the client so it stays compact in browser storage.
 */
export async function compressImageFileToDataUrl(file: File): Promise<string> {
  const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
  if (!allowedTypes.includes(file.type.toLowerCase())) {
    throw new Error("Format gambar harus PNG, JPG, WebP, atau GIF.");
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error("Ukuran file foto maksimal 4 MB.");
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Gagal membaca file foto."));
    reader.readAsDataURL(file);
  });

  // Preserve animated GIFs if already small
  if (file.type.toLowerCase() === "image/gif" && file.size <= 350 * 1024) {
    const verified = safeImageDataUrl(rawDataUrl);
    if (!verified) throw new Error("File GIF tidak valid.");
    return verified;
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Gagal memproses gambar."));
    el.src = rawDataUrl;
  });

  const maxSide = 960;
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > maxSide || h > maxSide) {
    const ratio = Math.min(maxSide / w, maxSide / h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung kompresi gambar.");
  }
  ctx.drawImage(img, 0, 0, w, h);

  const isPng = file.type.toLowerCase() === "image/png";
  const output = isPng
    ? canvas.toDataURL("image/png")
    : canvas.toDataURL("image/jpeg", 0.8);

  // If PNG is still large (> 400KB), convert to JPEG with white background
  const finalUrl =
    isPng && output.length > 520 * 1024
      ? (() => {
          const jpgCanvas = document.createElement("canvas");
          jpgCanvas.width = w;
          jpgCanvas.height = h;
          const jpgCtx = jpgCanvas.getContext("2d");
          if (jpgCtx) {
            jpgCtx.fillStyle = "#ffffff";
            jpgCtx.fillRect(0, 0, w, h);
            jpgCtx.drawImage(img, 0, 0, w, h);
            return jpgCanvas.toDataURL("image/jpeg", 0.82);
          }
          return output;
        })()
      : output;

  const verified = safeImageDataUrl(finalUrl);
  if (!verified) {
    throw new Error("Hasil proses foto tidak valid.");
  }
  return verified;
}

export const MATH_SYMBOLS = [
  "×", "÷", "±", "≠", "≤", "≥", "≈", "°", "²", "³",
  "½", "⅓", "¼", "¾", "π", "√", "→", "⇒", "∠", "△",
  "□", "○", "✓", "✗", "∞", "%", "Rp", "cm²", "m³", "℃",
];
