import React from "react";
import { ExternalLink, Image as ImageIcon, Link2, Play, X } from "lucide-react";
import { SoalMediaItem } from "../types";
import { getMediaSafeHref, getYouTubeEmbedUrl, safeMediaImageSrc } from "../utils/soalMedia";

interface SoalMediaStripProps {
  media?: SoalMediaItem[];
  variant?: "dark" | "light";
  onRemove?: (mediaId: string) => void;
}

export const SoalMediaStrip: React.FC<SoalMediaStripProps> = ({
  media,
  variant = "dark",
  onRemove,
}) => {
  if (!media || media.length === 0) return null;

  const isLight = variant === "light";
  const cardCls = isLight
    ? "bg-white border border-slate-200 rounded-xl p-2.5 flex flex-col gap-2 shadow-sm"
    : "bg-panel-alt/80 border border-line rounded-xl p-2.5 flex flex-col gap-2";
  const labelCls = isLight
    ? "text-[11px] font-semibold text-slate-600 truncate"
    : "text-[11px] font-semibold text-sky-brand truncate";
  const linkCls = isLight
    ? "text-[11px] font-semibold text-[#0b4f9f] hover:underline inline-flex items-center gap-1"
    : "text-[11px] font-semibold text-sky-brand hover:underline inline-flex items-center gap-1";
  const removeBtnCls =
    "h-6 px-2 rounded-md bg-danger/15 border border-danger/45 text-[10px] font-bold text-[#ffb4b4] hover:bg-danger/25 inline-flex items-center gap-1 shrink-0 transition";

  return (
    <div className="flex flex-wrap items-start gap-3">
      {media.map((item, idx) => {
        if (item.kind === "image") {
          const safeSrc = safeMediaImageSrc(item.url);
          if (!safeSrc) return null;
          return (
            <div key={item.id} className={`${cardCls} w-full max-w-[230px]`}>
              <div className="rounded-lg overflow-hidden bg-white grid place-items-center max-h-[170px] border border-line/40">
                <img
                  src={safeSrc}
                  alt={item.label || `Foto #${idx + 1}`}
                  className="max-h-[168px] w-auto object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={`${labelCls} inline-flex items-center gap-1 min-w-0`}>
                  <ImageIcon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{item.label || `Foto #${idx + 1}`}</span>
                </span>
                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    className={removeBtnCls}
                  >
                    <X className="w-2.5 h-2.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
            </div>
          );
        }

        if (item.kind === "video") {
          const ytEmbed = getYouTubeEmbedUrl(item.youtubeId);
          const safeHref = getMediaSafeHref(item);
          return (
            <div key={item.id} className={`${cardCls} w-full sm:w-[340px] max-w-full`}>
              {ytEmbed ? (
                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black border border-line/40">
                  <iframe
                    src={ytEmbed}
                    title={item.label || `Video #${idx + 1}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                    className="w-full h-full border-0"
                  />
                </div>
              ) : safeHref ? (
                <video
                  controls
                  preload="metadata"
                  src={safeHref}
                  className="w-full max-h-[200px] rounded-lg bg-black border border-line/40"
                />
              ) : null}

              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkCls}
                >
                  <Play className="w-3 h-3 shrink-0" />
                  <span>Buka video di tab baru</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                </a>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className={`${labelCls} inline-flex items-center gap-1 min-w-0`}>
                  <Play className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {item.label || (ytEmbed ? `Video YouTube #${idx + 1}` : `Video #${idx + 1}`)}
                  </span>
                </span>
                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    className={removeBtnCls}
                  >
                    <X className="w-2.5 h-2.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>
            </div>
          );
        }

        // External link card
        const safeHref = getMediaSafeHref(item);
        if (!safeHref) return null;
        return (
          <div key={item.id} className={`${cardCls} max-w-[340px]`}>
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`rounded-lg px-3 py-2 border flex items-center gap-2 transition ${
                isLight
                  ? "bg-slate-50 border-slate-200 text-[#0b4f9f] hover:bg-sky-50"
                  : "bg-panel border-line text-sky-brand hover:border-sky-brand"
              }`}
            >
              <Link2 className="w-4 h-4 shrink-0" />
              <span className="text-xs font-semibold truncate">{item.label || safeHref}</span>
              <ExternalLink className="w-3 h-3 shrink-0 ml-auto" />
            </a>
            <div className="flex items-center justify-between gap-2">
              <span className={`${labelCls} opacity-80 truncate`}>{safeHref}</span>
              {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  className={removeBtnCls}
                >
                  <X className="w-2.5 h-2.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
