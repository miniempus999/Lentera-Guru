export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return ch;
    }
  });
}

const ALLOWED_TAGS = new Set([
  "H3",
  "H4",
  "P",
  "B",
  "STRONG",
  "I",
  "EM",
  "U",
  "OL",
  "UL",
  "LI",
  "TABLE",
  "THEAD",
  "TBODY",
  "TR",
  "TH",
  "TD",
  "BR",
  "IMG",
  "A",
  "SPAN",
]);

const DROP_ENTIRELY = new Set([
  "SCRIPT",
  "STYLE",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "SVG",
  "MATH",
  "LINK",
  "META",
]);

export function sanitizeDocHtml(rawHtml: string): string {
  const cleaned = String(rawHtml || "")
    .replace(/^```(?:html)?\s*/i, "")
    .replace(/```\s*$/i, "");

  const parsed = new DOMParser().parseFromString(`<div>${cleaned}</div>`, "text/html");
  const root = parsed.body.firstChild;
  if (!root) return "";

  const walk = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const el = child as HTMLElement;
      if (DROP_ENTIRELY.has(el.tagName)) {
        el.remove();
        continue;
      }
      if (!ALLOWED_TAGS.has(el.tagName)) {
        walk(el);
        el.replaceWith(...Array.from(el.childNodes));
        continue;
      }

      if (el.tagName === "IMG") {
        const rawSrc = el.getAttribute("src") || "";
        const safeSrc = safeImageDataUrl(rawSrc) || safeHttpsUrl(rawSrc);
        if (!safeSrc) {
          el.remove();
          continue;
        }
        const safeAlt = (el.getAttribute("alt") || "Gambar soal").slice(0, 120);
        for (const attr of Array.from(el.attributes)) {
          el.removeAttribute(attr.name);
        }
        el.setAttribute("src", safeSrc);
        el.setAttribute("alt", safeAlt);
        el.setAttribute("style", "max-width:280px;max-height:200px;height:auto;border-radius:6px;margin:6px 0;display:block;");
        continue;
      }

      if (el.tagName === "A") {
        const rawHref = el.getAttribute("href") || "";
        const safeHref = safeHttpsUrl(rawHref);
        for (const attr of Array.from(el.attributes)) {
          el.removeAttribute(attr.name);
        }
        if (safeHref) {
          el.setAttribute("href", safeHref);
          el.setAttribute("target", "_blank");
          el.setAttribute("rel", "noopener noreferrer");
        }
        walk(el);
        continue;
      }

      if (el.tagName === "SPAN") {
        const cls = (el.getAttribute("class") || "").trim();
        const dir = (el.getAttribute("dir") || "").trim().toLowerCase();
        const lang = (el.getAttribute("lang") || "").trim().toLowerCase();
        for (const attr of Array.from(el.attributes)) {
          el.removeAttribute(attr.name);
        }
        if (cls === "arabic-text") el.setAttribute("class", "arabic-text");
        if (dir === "rtl") el.setAttribute("dir", "rtl");
        if (lang === "ar") el.setAttribute("lang", "ar");
        walk(el);
        continue;
      }

      const attrs = Array.from(el.attributes);
      for (const attr of attrs) {
        const name = attr.name.toLowerCase();
        const isSpan =
          (el.tagName === "TD" || el.tagName === "TH") &&
          (name === "colspan" || name === "rowspan");
        if (!isSpan) {
          el.removeAttribute(attr.name);
          continue;
        }
        const n = Number.parseInt(attr.value, 10);
        if (!Number.isFinite(n) || n < 1 || n > 50) {
          el.removeAttribute(attr.name);
        } else {
          el.setAttribute(name, String(n));
        }
      }
      walk(el);
    }
  };

  walk(root);
  return (root as HTMLElement).innerHTML;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, "_").replace(/\s+/g, " ").trim().slice(0, 120) || "Perangkat_Ajar";
}

export function safeHttpsUrl(raw: string | undefined | null): string {
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : "";
  } catch {
    return "";
  }
}

export function safeImageDataUrl(raw: string | undefined | null): string {
  if (!raw || typeof raw !== "string") return "";
  return /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(raw) ? raw : "";
}

export async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "true");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
