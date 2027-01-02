export const PJOK_STATIC_AUDIO_VERSION = "20270102";

/**
 * Curated PJOK 3D videos that already have pre-generated static MP3 narration
 * in /public/audio/pjok/<slug>.mp3 (recorded with default voice "Puck" / Guru PJOK).
 * Playback uses zero Gemini TTS API quota.
 */
export const AVAILABLE_PJOK_AUDIO_SLUGS = new Set<string>([
  "bounce-pass-basket",
  "chest-pass-basket",
  "dribel-basket",
  "overhead-pass-basket",
  "shooting-basket",
  "heading-bola-sepak",
  "menghentikan-bola-sepak",
  "mengoper-bola-sepak",
  "shooting-bola-sepak",
  "passing-atas-voli",
  "passing-bawah-voli",
  "servis-atas-voli",
  "servis-bawah-voli",
]);

function normalizeVideoKey(raw: string): string {
  return (raw || "")
    .toLowerCase()
    .replace(/\.mp4$|\.webm$|\.mov$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolvePjokVideoSlug(fileName: string, title = ""): string | null {
  const hay = normalizeVideoKey(`${fileName} ${title}`);
  if (!hay) return null;

  // Bola Basket
  if (/\bbounce\s*pass\b/.test(hay)) return "bounce-pass-basket";
  if (/\bchest\s*pass\b/.test(hay)) return "chest-pass-basket";
  if (/\boverhead\s*pass\b/.test(hay)) return "overhead-pass-basket";
  if (/\bdrib(el|le|bling)\b/.test(hay) && /\bbasket\b/.test(hay)) return "dribel-basket";
  if (/\bshoot(ing)?\b/.test(hay) && /\bbasket\b/.test(hay)) return "shooting-basket";

  // Sepak Bola
  if (/\bheading\b|\bsundul/.test(hay)) return "heading-bola-sepak";
  if (/\bmenghentikan\b|\bkontrol\b/.test(hay)) return "menghentikan-bola-sepak";
  if (/\bmengoper\b/.test(hay)) return "mengoper-bola-sepak";
  if (/\bshoot(ing)?\b/.test(hay) && /\bsepak\b|\bbola\s*sepak\b|\bsoccer\b/.test(hay)) {
    return "shooting-bola-sepak";
  }

  // Bola Voli
  if (/\bpassing\s*atas\b/.test(hay)) return "passing-atas-voli";
  if (/\bpassing\s*bawah\b/.test(hay)) return "passing-bawah-voli";
  if (/\bservis\s*atas\b/.test(hay)) return "servis-atas-voli";
  if (/\bservis\s*bawah\b/.test(hay)) return "servis-bawah-voli";

  return null;
}

export function getStaticPjokAudioUrl(fileName: string, title = ""): string | null {
  const slug = resolvePjokVideoSlug(fileName, title);
  if (!slug || !AVAILABLE_PJOK_AUDIO_SLUGS.has(slug)) return null;
  return `/audio/pjok/${encodeURIComponent(slug)}.mp3?v=${PJOK_STATIC_AUDIO_VERSION}`;
}
