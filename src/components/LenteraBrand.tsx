import React, { useEffect, useState } from "react";
import { DEFAULT_BRAND_LOGO_URL, safeBrandLogoUrl, useBrandLogo } from "../utils/brandLogo";

const DEFAULT_LENTERA_TAGLINE = "Layanan Edukasi, Terpadu & Refleksi Ajar";

interface LenteraBrandProps {
  size?: "sm" | "md" | "lg";
  tagline?: string;
  subtitle?: string;
  overrideLogoUrl?: string;
}

export const LenteraBrand: React.FC<LenteraBrandProps> = ({
  size = "md",
  tagline,
  subtitle,
  overrideLogoUrl,
}) => {
  const resolvedTagline = tagline ?? (size === "lg" ? DEFAULT_LENTERA_TAGLINE : undefined);
  const { logoUrl } = useBrandLogo();
  const activeUrl = safeBrandLogoUrl(overrideLogoUrl || logoUrl);
  const [imgSrc, setImgSrc] = useState(activeUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgSrc(activeUrl);
    setImgFailed(false);
  }, [activeUrl]);

  const boxCls =
    size === "sm"
      ? "w-9 h-9 rounded-xl"
      : size === "lg"
        ? "w-16 h-16 rounded-2xl"
        : "w-10 h-10 rounded-xl";

  const svgCls = size === "sm" ? "w-6 h-6" : size === "lg" ? "w-8 h-8" : "w-7 h-7";
  const titleCls =
    size === "sm"
      ? "text-[15px]"
      : size === "lg"
        ? "text-[22px]"
        : "text-[17px]";

  const gradId = `lenteraGlass_${size}`;

  const handleImgError = () => {
    if (imgSrc !== DEFAULT_BRAND_LOGO_URL) {
      setImgSrc(DEFAULT_BRAND_LOGO_URL);
      return;
    }
    setImgFailed(true);
  };

  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className={`relative ${boxCls} bg-[#21090c] border border-amber-400/55 grid place-items-center shadow-[0_0_20px_rgba(251,191,36,0.22)] shrink-0 overflow-hidden`}
        aria-hidden="true"
      >
        {!imgFailed ? (
          <img
            src={imgSrc}
            alt="Logo LENTERA GURU"
            onError={handleImgError}
            className="w-full h-full object-cover block"
          />
        ) : (
          <>
            <div className="absolute inset-1 rounded-full bg-amber-400/25 blur-md animate-lantern-glow" />
            <svg
              viewBox="0 0 40 40"
              className={`relative z-10 ${svgCls} animate-lantern-sway drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]`}
              fill="none"
            >
              <path
                d="M16 7a4 4 0 0 1 8 0"
                stroke="#fcd34d"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M13 13c0-2.8 3.1-5 7-5s7 2.2 7 5H13Z"
                fill="#92400e"
                stroke="#fbbf24"
                strokeWidth="1.2"
              />
              <rect x="11.5" y="12.5" width="17" height="2.4" rx="1.2" fill="#f59e0b" />
              <path
                d="M14 15h12l1.4 13.2a1.8 1.8 0 0 1-1.8 2H14.4a1.8 1.8 0 0 1-1.8-2L14 15Z"
                fill={`url(#${gradId})`}
                stroke="#fbbf24"
                strokeWidth="1.2"
              />
              <path
                d="M17.2 15v15M22.8 15v15"
                stroke="#92400e"
                strokeWidth="0.9"
                strokeOpacity="0.65"
              />
              <path
                className="animate-lantern-flame"
                d="M20 18.2c1.9 2.3 2.8 4 2.8 5.6a2.8 2.8 0 1 1-5.6 0c0-1.6.9-3.3 2.8-5.6Z"
                fill="#fef08a"
              />
              <path
                className="animate-lantern-flame"
                d="M20 21.1c.9 1.1 1.4 2 1.4 2.8a1.4 1.4 0 1 1-2.8 0c0-.8.5-1.7 1.4-2.8Z"
                fill="#f97316"
              />
              <rect
                x="11.5"
                y="29.8"
                width="17"
                height="2.6"
                rx="1.3"
                fill="#b45309"
                stroke="#fbbf24"
                strokeWidth="1"
              />
              <path d="M15 32.4h10l-1.2 2H16.2l-1.2-2Z" fill="#78350f" />
              <defs>
                <linearGradient
                  id={gradId}
                  x1="20"
                  y1="15"
                  x2="20"
                  y2="30"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#fef9c3" stopOpacity="0.95" />
                  <stop offset="0.55" stopColor="#fbbf24" stopOpacity="0.72" />
                  <stop offset="1" stopColor="#ea580c" stopOpacity="0.55" />
                </linearGradient>
              </defs>
            </svg>
          </>
        )}
      </div>

      <div className="min-w-0">
        <div
          className={`font-lentera font-extrabold ${titleCls} tracking-[0.02em] leading-none lentera-wordmark whitespace-nowrap`}
        >
          LENTERA GURU
        </div>
        {resolvedTagline && (
          <div className="font-lentera-tagline italic font-semibold text-[15px] sm:text-[16px] leading-snug text-amber-200/90 tracking-[0.015em] mt-1">
            {resolvedTagline}
          </div>
        )}
        {subtitle && (
          <div
            className={`font-medium text-muted tracking-wide ${
              resolvedTagline
                ? "text-[11px] mt-0.5 leading-snug"
                : "text-[11px] mt-1 truncate"
            }`}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
