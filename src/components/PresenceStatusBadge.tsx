import React, { useId } from "react";

interface PresenceStatusBadgeProps {
  online: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  showLabel?: boolean;
  labelPosition?: "top" | "bottom";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PresenceStatusBadgeProps["size"]>, string> = {
  xs: "w-9 h-9",
  sm: "w-12 h-12",
  md: "w-16 h-16",
  lg: "w-20 h-20",
};

export const PresenceStatusBadge: React.FC<PresenceStatusBadgeProps> = ({
  online,
  size = "sm",
  showLabel = true,
  labelPosition = "top",
  className = "",
}) => {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const glowId = `presence-glow-${safeId}`;
  const textGlowId = `presence-text-glow-${safeId}`;

  const strokePrimary = online ? "#5dff83" : "#ff5c5c";
  const strokeGlow = online ? "#16e54c" : "#ef2d2d";
  const labelText = online ? "ONLINE" : "OFFLINE";
  const labelClass = online
    ? "text-[#6bff8f] drop-shadow-[0_0_8px_rgba(34,255,102,0.85)]"
    : "text-[#ff6b6b] drop-shadow-[0_0_8px_rgba(255,59,59,0.85)]";

  return (
    <div
      className={`inline-flex flex-col items-center justify-center shrink-0 select-none ${className}`}
      role="status"
      aria-label={online ? "Status Online" : "Status Offline"}
      title={online ? "Online" : "Offline"}
    >
      {showLabel && labelPosition === "top" && (
        <span
          className={`mb-1 text-[9px] font-bold tracking-[0.2em] leading-none font-mono ${labelClass}`}
        >
          {labelText}
        </span>
      )}

      <div
        className={`relative flex items-center justify-center rounded-full bg-[#04091b] ring-1 ${
          online
            ? "ring-[#22ff66]/30 shadow-[0_0_16px_rgba(34,255,102,0.22)]"
            : "ring-[#ff4444]/30 shadow-[0_0_14px_rgba(255,59,59,0.18)]"
        } ${SIZE_CLASSES[size]}`}
      >
        <svg
          viewBox="0 0 120 120"
          className={`w-full h-full ${online ? "animate-[pulse_2.8s_ease-in-out_infinite] motion-reduce:animate-none" : ""}`}
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.6" result="blur1" />
              <feGaussianBlur stdDeviation="0.9" result="blur2" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="blur2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={textGlowId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g
            stroke={strokeGlow}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
            filter={`url(#${glowId})`}
          >
            {/* Outer segmented circuit arcs */}
            <path d="M 33 17 A 50 50 0 0 1 88 18" />
            <path d="M 96 32 A 50 50 0 0 1 97 86" />
            <path d="M 80 105 A 50 50 0 0 1 11 58" />
            <path d="M 11 49 A 50 50 0 0 1 21 26" />

            {/* Inner circular track arcs */}
            <path d="M 27 25 A 42 42 0 0 1 92 25" />
            <path d="M 101 44 A 42 42 0 0 1 92 92" />
            <path d="M 86 96 A 42 42 0 0 1 24 89" />
            <path d="M 18 76 A 42 42 0 0 1 21 36" />

            {/* Circuit nodes */}
            <circle cx="24" cy="22" r="4" fill="#04091b" />
            <circle cx="96" cy="28" r="4" fill="#04091b" />
            <circle cx="21" cy="87" r="4" fill="#04091b" />
            <circle cx="96" cy="96" r="4" fill="#04091b" />
          </g>

          <g
            stroke={strokePrimary}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Outer segmented circuit arcs crisp core */}
            <path d="M 33 17 A 50 50 0 0 1 88 18" />
            <path d="M 96 32 A 50 50 0 0 1 97 86" />
            <path d="M 80 105 A 50 50 0 0 1 11 58" />
            <path d="M 11 49 A 50 50 0 0 1 21 26" />

            {/* Inner circular track arcs crisp core */}
            <path d="M 27 25 A 42 42 0 0 1 92 25" />
            <path d="M 101 44 A 42 42 0 0 1 92 92" />
            <path d="M 86 96 A 42 42 0 0 1 24 89" />
            <path d="M 18 76 A 42 42 0 0 1 21 36" />

            {/* Circuit nodes */}
            <circle cx="24" cy="22" r="3.6" fill="#04091b" />
            <circle cx="96" cy="28" r="3.6" fill="#04091b" />
            <circle cx="21" cy="87" r="3.6" fill="#04091b" />
            <circle cx="96" cy="96" r="3.6" fill="#04091b" />
          </g>

          {/* Router + status symbol with glow */}
          <g
            stroke={strokePrimary}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${textGlowId})`}
          >
            {online ? (
              <g>
                {/* Globe icon */}
                <circle cx="60" cy="45" r="15.5" fill="#04091b" />
                <ellipse cx="60" cy="45" rx="7.2" ry="15.5" />
                <line x1="44.5" y1="45" x2="75.5" y2="45" />
                <path d="M 48 36.5 Q 60 40.5 72 36.5" />
                <path d="M 48 53.5 Q 60 49.5 72 53.5" />
              </g>
            ) : (
              <g>
                {/* Alert exclamation circle */}
                <circle cx="60" cy="45" r="14.5" fill="#04091b" />
                <line x1="60" y1="36.5" x2="60" y2="46.5" strokeWidth="2.8" />
                <circle cx="60" cy="52" r="1.4" fill={strokePrimary} strokeWidth="1.2" />
              </g>
            )}

            {/* Left & Right antennas */}
            <path d="M 39 66 L 35.5 38 Q 35.5 35.2 38 35.5 Q 40.2 35.8 40.8 38.5 L 45.2 66 Z" fill="#04091b" />
            <path d="M 81 66 L 84.5 38 Q 84.5 35.2 82 35.5 Q 79.8 35.8 79.2 38.5 L 74.8 66 Z" fill="#04091b" />

            {/* Router body */}
            <rect x="29" y="66" width="62" height="22" rx="7.5" fill="#04091b" />

            {/* Router LED indicators */}
            <rect x="39" y="75.2" width="7.2" height="3.8" rx="1.5" />
            <rect x="50.5" y="75.2" width="7.2" height="3.8" rx="1.5" />
            <rect x="62" y="75.2" width="7.2" height="3.8" rx="1.5" />
            <rect x="73.5" y="75.2" width="7.2" height="3.8" rx="1.5" />

            {/* Router feet */}
            <path d="M 38.5 88 L 38.5 91 Q 38.5 93 40.5 93 L 47 93 Q 49 93 49 91 L 49 88" />
            <path d="M 71 88 L 71 91 Q 71 93 73 93 L 79.5 93 Q 81.5 93 81.5 91 L 81.5 88" />
          </g>
        </svg>
      </div>

      {showLabel && labelPosition === "bottom" && (
        <span
          className={`mt-1 text-[9px] font-bold tracking-[0.2em] leading-none font-mono ${labelClass}`}
        >
          {labelText}
        </span>
      )}
    </div>
  );
};
