import React from "react";
import { MateriAvatarStyle } from "../types";
import { getTeacherAvatarMeta } from "../utils/teacherAvatars";

export type AvatarPose = "idle" | "talking" | "pointing" | "happy";

interface TeacherAvatarProps {
  style: MateriAvatarStyle;
  pose: AvatarPose;
  size?: "xs" | "sm" | "md";
}

export const TeacherAvatar: React.FC<TeacherAvatarProps> = ({
  style,
  pose,
  size = "md",
}) => {
  const meta = getTeacherAvatarMeta(style);
  const isTalking = pose === "talking";
  const isHappy = pose === "happy";

  const dims =
    size === "xs"
      ? "w-10 h-10 rounded-xl"
      : size === "sm"
        ? "w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl"
        : "w-28 h-28 sm:w-32 sm:h-32 rounded-[26px]";

  return (
    <div
      className={`${dims} bg-gradient-to-b from-white via-[#f8fafc] to-[#e2e8f0] border overflow-hidden shrink-0 flex items-center justify-center relative transition-all duration-300 ${
        isTalking
          ? "border-sky-400 shadow-[0_0_0_3px_rgba(56,189,248,0.35),0_10px_24px_rgba(11,31,58,0.18)]"
          : isHappy
            ? "border-amber-300/90 shadow-[0_10px_24px_rgba(11,31,58,0.16)]"
            : "border-slate-200/90 shadow-[0_6px_18px_rgba(11,31,58,0.12)]"
      }`}
      aria-label={`Avatar ${meta.label}`}
    >
      <img
        src={meta.thumbnailUrl}
        alt={meta.label}
        draggable={false}
        className={`w-full h-full object-contain object-top select-none transition-transform duration-300 ${
          size === "xs" ? "scale-[1.45] translate-y-[18%]" : "scale-[1.08] translate-y-[2%]"
        } ${isTalking ? "animate-avatar-bob" : ""}`}
      />
      {isTalking && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] ring-2 ring-sky-400/60 animate-pulse"
        />
      )}
    </div>
  );
};
