const ARABIC_CHAR_CLASS =
  "\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF";

const ARABIC_DETECT_RE = new RegExp(`[${ARABIC_CHAR_CLASS}]`);

// Match contiguous runs of Arabic letters/harakat/digits, allowing spaces and common Arabic punctuation between Arabic words.
const ARABIC_RUN_RE = new RegExp(
  `([${ARABIC_CHAR_CLASS}]+(?:[\\s\\u060C\\u061B\\u061F\\u0640\\u0660-\\u0669\\u06F0-\\u06F9\\u06DD\\u06DE\\u06E9]+|[\\-\\(\\):.,!«»﴿﴾]*[${ARABIC_CHAR_CLASS}]+)*)`,
  "g"
);

const ISLAMIC_ARABIC_SUBJECT_RE =
  /\bpai\b|agama\s*islam|al[\s-]*qur['’]?an|quran|\bbtq\b|baca\s*tulis\s*al[\s-]*qur|bahasa\s*arab|\barab\b|akidah|aqidah|fikih|fiqih|\bski\b|sejarah\s*kebudayaan\s*islam|hadis|hadits|tajwid|tahfidz|tahfiz|hijaiyah|asmaul\s*husna|iqro|iqra/i;

export function hasArabicScript(text: string | undefined | null): boolean {
  if (!text) return false;
  return ARABIC_DETECT_RE.test(text);
}

export function isIslamicOrArabicSubject(
  mapel: string | undefined | null,
  topic?: string | null
): boolean {
  const combined = `${mapel || ""} ${topic || ""}`.trim();
  if (!combined) return false;
  return ISLAMIC_ARABIC_SUBJECT_RE.test(combined);
}

export const ARABIC_AI_INSTRUCTION = [
  "ATURAN KHUSUS PENULISAN AYAT AL-QUR'AN, HADIS, DOA & HURUF ARAB:",
  "- Tulis huruf Arab/hijaiyah, ayat Al-Qur'an, potongan hadis, doa harian, dan kosakata Bahasa Arab menggunakan aksara Arab Unicode yang jelas dengan harakat/syakal LENGKAP (fathah, kasrah, dhammah, sukun, tasydid, tanwin).",
  "- Saat mengutip ayat Al-Qur'an, WAJIB sertakan: (1) teks Arab berharakat lengkap, (2) nama surah & nomor ayat (contoh: QS. Al-Fatihah [1]: 1), (3) transliterasi Latin yang benar, dan (4) terjemahan Bahasa Indonesia baku.",
  "- Saat mengutip huruf hijaiyah atau hukum tajwid (misalnya mad, idgham, ikhfa, izhar), tampilkan contoh huruf/lafaz Arab berharakat agar siswa SD mudah membaca.",
  "- JANGAN membungkus teks Arab dengan tanda backtick (`) atau blok kode; tulis langsung sebagai teks biasa agar sistem menatanya otomatis kanan-ke-kiri (RTL) dengan font Al-Qur'an.",
  "- UTAMAKAN akurasi tinggi: jika tidak 100% yakin dengan lafaz/harakat suatu ayat panjang atau hadis, cukup tulis referensi surah/ayatnya dan tambahkan catatan '(mohon verifikasi mushaf)' daripada mengarang lafaz.",
].join("\n");

export function getArabicInstruction(
  mapel: string | undefined | null,
  topic?: string | null
): string {
  return isIslamicOrArabicSubject(mapel, topic) ? ARABIC_AI_INSTRUCTION : "";
}

export interface TextSegment {
  text: string;
  isArabic: boolean;
}

export function splitArabicSegments(text: string): TextSegment[] {
  if (!text) return [];
  if (!hasArabicScript(text)) return [{ text, isArabic: false }];

  const segments: TextSegment[] = [];
  let lastIdx = 0;
  ARABIC_RUN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ARABIC_RUN_RE.exec(text)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ text: text.slice(lastIdx, match.index), isArabic: false });
    }
    segments.push({ text: match[0], isArabic: true });
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < text.length) {
    segments.push({ text: text.slice(lastIdx), isArabic: false });
  }
  return segments;
}

/**
 * Safely wraps contiguous Arabic script runs inside HTML text nodes
 * in <span class="arabic-text" dir="rtl" lang="ar">...</span> without touching tags or attributes.
 */
export function wrapArabicHtml(html: string): string {
  if (!html || !hasArabicScript(html)) return html;
  if (typeof DOMParser === "undefined") return html;

  const parsed = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const root = parsed.body.firstChild;
  if (!root) return html;

  const doc = parsed;
  const walk = (node: Node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (
        el.tagName === "SCRIPT" ||
        el.tagName === "STYLE" ||
        el.classList.contains("arabic-text")
      ) {
        return;
      }
      for (const child of Array.from(el.childNodes)) {
        walk(child);
      }
      return;
    }

    if (node.nodeType !== Node.TEXT_NODE) return;
    const text = node.nodeValue || "";
    if (!hasArabicScript(text)) return;

    const segments = splitArabicSegments(text);
    if (!segments.some((s) => s.isArabic)) return;

    const frag = doc.createDocumentFragment();
    for (const seg of segments) {
      if (seg.isArabic) {
        const span = doc.createElement("span");
        span.className = "arabic-text";
        span.setAttribute("dir", "rtl");
        span.setAttribute("lang", "ar");
        span.textContent = seg.text;
        frag.appendChild(span);
      } else {
        frag.appendChild(doc.createTextNode(seg.text));
      }
    }
    node.parentNode?.replaceChild(frag, node);
  };

  walk(root);
  return (root as HTMLElement).innerHTML;
}
