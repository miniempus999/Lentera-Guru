import React from "react";
import { MateriAvatarStyle } from "../types";

export type AvatarPose = "idle" | "talking" | "pointing" | "happy";

interface TeacherAvatarProps {
  style: MateriAvatarStyle;
  pose: AvatarPose;
  size?: "sm" | "md";
}

export const TeacherAvatar: React.FC<TeacherAvatarProps> = ({
  style,
  pose,
  size = "md",
}) => {
  const isBu = style === "bu_guru";
  const isTalking = pose === "talking";
  const isHappy = pose === "happy";
  const isPointing = pose === "pointing";

  const dims = size === "sm" ? "w-20 h-20" : "w-28 h-28 sm:w-32 sm:h-32";
  const uid = isBu ? "bu" : "pak";

  return (
    <div
      className={`${dims} rounded-2xl bg-gradient-to-br from-[#e0f2fe] via-[#f8fafc] to-[#dcfce7] border border-sky-200/90 shadow-[0_10px_24px_rgba(11,31,58,0.14)] overflow-hidden shrink-0 flex items-end justify-center relative`}
      aria-label={isBu ? "Avatar Bu Guru" : "Avatar Pak Guru"}
    >
      <svg
        viewBox="0 0 140 140"
        className="w-full h-full block"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbdcc1" />
            <stop offset="100%" stopColor="#efc09d" />
          </linearGradient>
          <linearGradient id={`hijab-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e40af" />
            <stop offset="55%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
          <linearGradient id={`blazer-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isBu ? "#0369a1" : "#0f766e"} />
            <stop offset="100%" stopColor={isBu ? "#0c4a6e" : "#115e59"} />
          </linearGradient>
          <linearGradient id={`hair-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b2f2f" />
            <stop offset="100%" stopColor="#1f1b1d" />
          </linearGradient>
          <radialGradient id={`bgGlow-${uid}`} cx="50%" cy="32%" r="55%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#bae6fd" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft studio halo behind teacher */}
        <circle cx="70" cy="54" r="52" fill={`url(#bgGlow-${uid})`} />

        {/* Subtle sound waves when actively speaking */}
        {isTalking && (
          <g stroke="#0284c7" strokeWidth="2.4" fill="none" strokeLinecap="round">
            <path d="M108,54 Q114,61 108,68" className="animate-avatar-wave" />
            <path
              d="M115,49 Q124,61 115,73"
              className="animate-avatar-wave"
              style={{ animationDelay: "0.18s" }}
            />
          </g>
        )}

        {/* Body & breathing wrapper */}
        <g className={isTalking ? "animate-avatar-bob" : ""}>
          {/* Back drape of Bu Guru hijab */}
          {isBu && (
            <path
              d="M32,68 C30,104 20,126 18,140 L122,140 C120,126 110,104 108,68 Z"
              fill={`url(#hijab-${uid})`}
            />
          )}

          {/* Shoulders / Tailored Blazer or Batik Shirt */}
          <path
            d="M16,142 C18,112 34,99 56,96 L70,100 L84,96 C106,99 122,112 124,142 Z"
            fill={`url(#blazer-${uid})`}
          />

          {/* Subtle blazer lapel lines */}
          <path
            d="M54,97 L64,132 L70,112 L76,132 L86,97 Z"
            fill="#ffffff"
          />
          <path
            d="M54,97 L46,112 L59,134 L65,124 Z"
            fill={isBu ? "#075985" : "#0d5d56"}
          />
          <path
            d="M86,97 L94,112 L81,134 L75,124 Z"
            fill={isBu ? "#075985" : "#0d5d56"}
          />

          {/* Crisp collar / modest tie / batik accent */}
          {isBu ? (
            <>
              <path d="M58,96 Q70,109 82,96 L70,112 Z" fill="#fef3c7" />
              {/* Small gold brooch */}
              <circle cx="84" cy="112" r="3.4" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" />
            </>
          ) : (
            <>
              <polygon points="70,100 62,108 70,116 78,108" fill="#e2e8f0" />
              <path d="M67,108 L73,108 L74,134 L70,140 L66,134 Z" fill="#0f172a" />
              <path d="M67,117 L73,115 M67,124 L73,122" stroke="#f59e0b" strokeWidth="1.2" opacity="0.7" />
            </>
          )}

          {/* Subtle Batik trim stripe on sleeves */}
          <path d="M26,120 Q36,118 42,140" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
          <path d="M114,120 Q104,118 98,140" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />

          {/* Attached animated right arm gesture (natural sleeve + open/pointing hand) */}
          <g
            style={{
              transformOrigin: "104px 118px",
              transition: "transform 0.35s cubic-bezier(0.16,1,0.3,1)",
              transform: isPointing
                ? "rotate(-26deg) translate(-2px, -6px)"
                : isTalking
                  ? "rotate(-14deg) translate(-1px, -3px)"
                  : isHappy
                    ? "rotate(-20deg) translate(-2px, -5px)"
                    : "rotate(0deg)",
            }}
          >
            {/* Sleeve */}
            <path
              d="M96,128 L108,98 L120,103 L109,134 Z"
              fill={isBu ? "#075985" : "#0d5d56"}
            />
            <rect
              x="105"
              y="95"
              width="15"
              height="6"
              rx="3"
              transform="rotate(20 112 98)"
              fill="#e2e8f0"
            />
            {/* Hand */}
            {(isPointing || isTalking || isHappy) && (
              <g transform="translate(115, 89) rotate(12)">
                <rect x="-5.5" y="-5" width="11" height="11" rx="4.5" fill={`url(#skin-${uid})`} />
                {isPointing ? (
                  <>
                    <rect x="-1.5" y="-14" width="3.8" height="11" rx="1.9" fill={`url(#skin-${uid})`} />
                    <rect x="2.5" y="-8" width="3.2" height="5" rx="1.6" fill="#eab692" />
                  </>
                ) : (
                  <>
                    <rect x="-4.5" y="-11" width="2.8" height="7.5" rx="1.4" fill={`url(#skin-${uid})`} />
                    <rect x="-1" y="-12.5" width="2.8" height="9" rx="1.4" fill={`url(#skin-${uid})`} />
                    <rect x="2.5" y="-11" width="2.6" height="7.5" rx="1.3" fill={`url(#skin-${uid})`} />
                  </>
                )}
              </g>
            )}
          </g>

          {/* Neck + gentle chin shadow */}
          <rect x="61" y="79" width="18" height="22" rx="8" fill="#eab895" />
          <path d="M61,84 Q70,92 79,84 L79,79 L61,79 Z" fill="#d89e78" opacity="0.65" />

          {/* Head & facial expression group (soft nod while speaking) */}
          <g className={isTalking ? "animate-avatar-nod" : ""}>
            {/* Bu Guru neat layered hijab crown & side folds */}
            {isBu ? (
              <>
                <path
                  d="M36,64 C35,28 50,18 70,18 C90,18 105,28 104,64 C104,88 92,98 70,99 C48,98 36,88 36,64 Z"
                  fill={`url(#hijab-${uid})`}
                />
                {/* Inner soft under-scarf (ciput) */}
                <path
                  d="M44,54 C46,32 57,26 70,26 C83,26 94,32 96,54 C89,40 51,40 44,54 Z"
                  fill="#0f172a"
                  opacity="0.38"
                />
                {/* Subtle fabric highlight curve */}
                <path
                  d="M43,40 C48,26 60,21 72,21"
                  fill="none"
                  stroke="#60a5fa"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  opacity="0.45"
                />
              </>
            ) : (
              <>
                {/* Pak Guru ears */}
                <ellipse cx="44" cy="59" rx="4.5" ry="7" fill="#eab895" />
                <ellipse cx="96" cy="59" rx="4.5" ry="7" fill="#eab895" />
                {/* Back hair silhouette */}
                <path
                  d="M42,56 C41,30 53,21 70,21 C87,21 99,30 98,56 L95,58 L45,58 Z"
                  fill={`url(#hair-${uid})`}
                />
              </>
            )}

            {/* Sculpted friendly face */}
            <path
              d="M46,56 C46,36 56,31 70,31 C84,31 94,36 94,56 C94,74 83,88 70,88 C57,88 46,74 46,56 Z"
              fill={`url(#skin-${uid})`}
            />

            {/* Pak Guru neat modern side-parted hair */}
            {!isBu && (
              <>
                <path
                  d="M43,54 C42,35 53,22 71,22 C88,22 98,32 97,53 C93,43 85,37 72,37 C63,37 54,39 48,45 Z"
                  fill={`url(#hair-${uid})`}
                />
                {/* Soft hair sheen */}
                <path
                  d="M52,32 C61,27 74,26 84,31"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="2"
                  strokeLinecap="round"
                  opacity="0.35"
                />
              </>
            )}

            {/* Bu Guru delicate hijab drape framing jaw */}
            {isBu && (
              <>
                <path
                  d="M45,52 C44,74 53,91 70,94 C87,91 96,74 95,52 C98,58 99,72 95,86 C89,96 80,101 70,102 C60,101 51,96 45,86 C41,72 42,58 45,52 Z"
                  fill={`url(#hijab-${uid})`}
                />
                <path
                  d="M49,88 Q70,100 91,88"
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="1.5"
                  opacity="0.35"
                />
              </>
            )}

            {/* Warm cheek tint */}
            <ellipse
              cx="54"
              cy="67"
              rx="5.5"
              ry="2.8"
              fill="#f43f5e"
              opacity={isHappy ? "0.26" : "0.14"}
            />
            <ellipse
              cx="86"
              cy="67"
              rx="5.5"
              ry="2.8"
              fill="#f43f5e"
              opacity={isHappy ? "0.26" : "0.14"}
            />

            {/* Soft nose line */}
            <path
              d="M70,56 Q72,63 68,65"
              fill="none"
              stroke="#c98e68"
              strokeWidth="1.6"
              strokeLinecap="round"
            />

            {/* Eyebrows (gentle lift when talking or happy) */}
            <g
              style={{
                transition: "transform 0.25s ease",
                transform: isTalking
                  ? "translateY(-1.2px)"
                  : isHappy
                    ? "translateY(-1.8px)"
                    : "translateY(0)",
              }}
            >
              <path
                d="M52,47 Q59,44 65,47.5"
                fill="none"
                stroke="#292524"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M75,47.5 Q81,44 88,47"
                fill="none"
                stroke="#292524"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            </g>

            {/* Expressive blinking eyes */}
            <g className="animate-avatar-blink">
              {/* Sclera */}
              <ellipse cx="59" cy="55.5" rx="4.6" ry="3.8" fill="#ffffff" />
              <ellipse cx="81" cy="55.5" rx="4.6" ry="3.8" fill="#ffffff" />
              {/* Warm dark iris */}
              <circle cx="59" cy="55.6" r="2.7" fill="#3b2618" />
              <circle cx="81" cy="55.6" r="2.7" fill="#3b2618" />
              <circle cx="59" cy="55.6" r="1.4" fill="#0f172a" />
              <circle cx="81" cy="55.6" r="1.4" fill="#0f172a" />
              {/* Crisp sparkle */}
              <circle cx="60.1" cy="54.5" r="0.9" fill="#ffffff" />
              <circle cx="82.1" cy="54.5" r="0.9" fill="#ffffff" />
              {/* Soft upper lash line */}
              <path
                d="M53.5,54 Q59,50.8 64.5,54"
                fill="none"
                stroke="#1c1917"
                strokeWidth={isBu ? "1.9" : "1.5"}
                strokeLinecap="round"
              />
              <path
                d="M75.5,54 Q81,50.8 86.5,54"
                fill="none"
                stroke="#1c1917"
                strokeWidth={isBu ? "1.9" : "1.5"}
                strokeLinecap="round"
              />
            </g>

            {/* Thin modern glasses (Pak Guru only for variety; Bu Guru stays crisp & warm) */}
            {!isBu && (
              <g stroke="#334155" strokeWidth="1.5" fill="rgba(255,255,255,0.08)">
                <rect x="51" y="50.5" width="16" height="10.5" rx="3.5" />
                <rect x="73" y="50.5" width="16" height="10.5" rx="3.5" />
                <line x1="67" y1="55" x2="73" y2="55" />
              </g>
            )}

            {/* Natural lip-sync mouth */}
            {isTalking ? (
              <g className="animate-avatar-talk">
                <path
                  d="M62,71 Q70,69.5 78,71 Q77,80 70,80 Q63,80 62,71 Z"
                  fill="#7f1d1d"
                />
                {/* Upper teeth hint */}
                <path d="M64,71.2 Q70,70.4 76,71.2 L75.5,73.2 L64.5,73.2 Z" fill="#ffffff" />
                {/* Soft tongue hint */}
                <ellipse cx="70" cy="78" rx="4" ry="1.8" fill="#fb7185" />
                {/* Crisp lip outline */}
                <path
                  d="M62,71 Q70,69.5 78,71 Q77,80 70,80 Q63,80 62,71 Z"
                  fill="none"
                  stroke="#9f1239"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
              </g>
            ) : isHappy ? (
              <g>
                <path
                  d="M60.5,70.5 Q70,82 79.5,70.5 Q70,73 60.5,70.5 Z"
                  fill="#ffffff"
                  stroke="#9f1239"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </g>
            ) : (
              <path
                d="M62.5,72.2 Q70,77.2 77.5,72.2"
                fill="none"
                stroke="#9f1239"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};
