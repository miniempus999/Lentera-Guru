/**
 * Strict allowlist sanitizer for AI-generated animated SVG illustrations.
 * We also render the sanitized SVG via an <img src="data:image/svg+xml;base64,...">
 * so browsers NEVER execute any script or external fetch while SMIL/CSS animations play smoothly.
 */

const ALLOWED_TAGS = new Set([
  "svg",
  "g",
  "defs",
  "lineargradient",
  "radialgradient",
  "stop",
  "clippath",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "path",
  "text",
  "tspan",
  "title",
  "desc",
  "animate",
  "animatetransform",
  "animatemotion",
  "style",
]);

const ALLOWED_ATTRS = new Set([
  "xmlns",
  "viewbox",
  "width",
  "height",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "d",
  "points",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "opacity",
  "transform",
  "transform-origin",
  "id",
  "class",
  "offset",
  "stop-color",
  "stop-opacity",
  "gradientunits",
  "gradienttransform",
  "clip-path",
  "font-size",
  "font-weight",
  "font-family",
  "text-anchor",
  "dominant-baseline",
  "letter-spacing",
  // SMIL animation attributes
  "attributename",
  "attributetype",
  "from",
  "to",
  "by",
  "values",
  "dur",
  "begin",
  "end",
  "repeatcount",
  "fill",
  "type",
  "calcmode",
  "keysplines",
  "keytimes",
  "path",
  "rotate",
]);

function isSafeCssValue(val: string): boolean {
  return !/javascript:|expression\(|@import|url\s*\(\s*['"]?\s*(?:https?:|data:|javascript:)/i.test(
    val
  );
}

export function sanitizeAnimatedSvg(raw: string | undefined): string {
  if (!raw || typeof window === "undefined") return "";
  const trimmed = raw.trim();
  const match = trimmed.match(/<svg[\s\S]*<\/svg>/i);
  if (!match) return "";
  const svgSource = match[0];
  if (svgSource.length > 60000) return "";

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgSource, "image/svg+xml");
    if (doc.querySelector("parsererror")) return "";
    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== "svg") return "";

    const sanitizeNode = (el: Element) => {
      const children = Array.from(el.children);
      for (const child of children) {
        const tag = child.tagName.toLowerCase();
        if (!ALLOWED_TAGS.has(tag)) {
          child.remove();
          continue;
        }
        if (tag === "style") {
          const css = child.textContent || "";
          if (!isSafeCssValue(css)) {
            child.remove();
            continue;
          }
        }
        for (const attr of Array.from(child.attributes)) {
          const name = attr.name.toLowerCase();
          if (name.startsWith("on") || !ALLOWED_ATTRS.has(name)) {
            child.removeAttribute(attr.name);
            continue;
          }
          if (!isSafeCssValue(attr.value)) {
            child.removeAttribute(attr.name);
          }
        }
        sanitizeNode(child);
      }
    };

    // Sanitize root attributes
    for (const attr of Array.from(root.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on") || !ALLOWED_ATTRS.has(name) || !isSafeCssValue(attr.value)) {
        root.removeAttribute(attr.name);
      }
    }
    root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    if (!root.getAttribute("viewBox")) {
      root.setAttribute("viewBox", "0 0 640 360");
    }

    sanitizeNode(root);
    return new XMLSerializer().serializeToString(root);
  } catch {
    return "";
  }
}

export function svgToSafeDataUrl(sanitizedSvg: string | undefined): string {
  if (!sanitizedSvg) return "";
  const clean = sanitizeAnimatedSvg(sanitizedSvg);
  if (!clean) return "";
  try {
    const utf8Bytes = new TextEncoder().encode(clean);
    let binary = "";
    for (let i = 0; i < utf8Bytes.length; i++) {
      binary += String.fromCharCode(utf8Bytes[i]);
    }
    return `data:image/svg+xml;base64,${btoa(binary)}`;
  } catch {
    return "";
  }
}
