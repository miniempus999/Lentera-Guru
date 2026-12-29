import React, { useEffect, useRef, useState } from "react";

interface SplitFlapTextProps {
  text: string;
  size?: "sm" | "md";
  className?: string;
}

interface FlapCellState {
  /** Character currently revealed as the settled base */
  current: string;
  /** Previous character folding downward across the top flap */
  prev: string;
  /** Monotonic counter used to restart the mechanical flip keyframes */
  flipId: number;
  /** Triggers brief highlight flash when locking into the final character */
  settledId: number;
}

const FLAP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomChar(): string {
  return FLAP_ALPHABET[Math.floor(Math.random() * FLAP_ALPHABET.length)];
}

/**
 * Authentic mechanical split-flap headline board (airport / station departure style).
 * When `text` changes, each tile executes a staggered cascade of real top-half / bottom-half
 * 3D hinge flips before locking onto the new CBT token with a crisp glow flash.
 */
export const SplitFlapText: React.FC<SplitFlapTextProps> = ({
  text,
  size = "md",
  className = "",
}) => {
  const safeText = text || "";
  const [cells, setCells] = useState<FlapCellState[]>(() =>
    safeText.split("").map((ch) => ({
      current: ch,
      prev: ch,
      flipId: 0,
      settledId: 0,
    }))
  );
  const timersRef = useRef<number[]>([]);
  const prevTextRef = useRef<string>(safeText);
  const isFirstMountRef = useRef<boolean>(true);
  const flipSeqRef = useRef<number>(1);

  useEffect(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const target = safeText.split("");
    const prevChars = prevTextRef.current.split("");
    prevTextRef.current = safeText;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || target.length === 0) {
      setCells(
        target.map((ch) => ({
          current: ch,
          prev: ch,
          flipId: 0,
          settledId: 0,
        }))
      );
      isFirstMountRef.current = false;
      return;
    }

    const animateAll = isFirstMountRef.current;
    isFirstMountRef.current = false;

    // Ensure cell array length matches target immediately
    setCells((old) =>
      target.map((ch, idx) =>
        old[idx]
          ? old[idx]
          : { current: ch === " " || ch === "-" ? ch : randomChar(), prev: ch, flipId: 0, settledId: 0 }
      )
    );

    const tickMs = 135;
    const staggerMs = 68;

    target.forEach((finalChar, idx) => {
      if (finalChar === " " || finalChar === "-") {
        setCells((old) => {
          const copy = [...old];
          copy[idx] = { current: finalChar, prev: finalChar, flipId: 0, settledId: 0 };
          return copy;
        });
        return;
      }

      const oldChar = prevChars[idx];
      const changed = animateAll || oldChar !== finalChar;
      if (!changed) return;

      const steps = animateAll ? 3 + (idx % 2) : 4 + (idx % 3);
      const startDelay = idx * staggerMs;

      for (let step = 1; step <= steps; step += 1) {
        const isLast = step === steps;
        const timerId = window.setTimeout(() => {
          const nextChar = isLast ? finalChar : randomChar();
          const seq = (flipSeqRef.current += 1);
          setCells((old) => {
            const copy = [...old];
            const prevShown = copy[idx]?.current ?? oldChar ?? randomChar();
            copy[idx] = {
              prev: prevShown,
              current: nextChar,
              flipId: seq,
              settledId: isLast ? seq : copy[idx]?.settledId ?? 0,
            };
            return copy;
          });
        }, startDelay + (step - 1) * tickMs);
        timersRef.current.push(timerId);
      }
    });

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [safeText]);

  const tileDims =
    size === "sm"
      ? "w-6 h-8 rounded-[5px]"
      : "w-10 h-[52px] sm:w-12 sm:h-[60px] rounded-lg";
  const fontSize =
    size === "sm"
      ? "text-sm leading-none"
      : "text-2xl sm:text-[32px] leading-none";
  const gapCls = size === "sm" ? "gap-0.5" : "gap-1 sm:gap-1.5";

  return (
    <span
      role="text"
      aria-label={safeText}
      className={`inline-flex items-center ${gapCls} select-all ${className}`}
    >
      {safeText.split("").map((ch, idx) => {
        if (ch === " ") {
          return (
            <span
              key={`sp-${idx}`}
              className={size === "sm" ? "w-1.5 inline-block" : "w-2 sm:w-3 inline-block"}
              aria-hidden="true"
            />
          );
        }

        const cell = cells[idx] ?? { current: ch, prev: ch, flipId: 0, settledId: 0 };
        const isFlipping = cell.flipId > 0;

        return (
          <span
            key={`tile-${idx}`}
            aria-hidden="true"
            className={`split-flap-tile relative inline-block ${tileDims} bg-[#091222] border border-sky-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_12px_rgba(0,0,0,0.45)] overflow-hidden ${
              cell.settledId > 0 ? "animate-split-flap-settle" : ""
            }`}
          >
            {/* 1. Static TOP half showing NEW character (revealed as old top flap folds down) */}
            <span className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#13223b] to-[#0d182b]">
              <span
                className={`absolute inset-x-0 top-0 h-[200%] flex items-center justify-center font-mono font-extrabold ${fontSize} text-lime-brand tabular-nums drop-shadow-[0_0_8px_rgba(163,230,53,0.28)]`}
              >
                {cell.current}
              </span>
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.07] to-transparent" />
            </span>

            {/* 2. Static BOTTOM half showing PREVIOUS character until the new bottom flap snaps over it */}
            <span className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#0b1526] to-[#09111f]">
              <span
                className={`absolute inset-x-0 bottom-0 h-[200%] flex items-center justify-center font-mono font-extrabold ${fontSize} text-lime-brand tabular-nums`}
              >
                {isFlipping ? cell.prev : cell.current}
              </span>
            </span>

            {/* 3. Animated TOP flap (OLD char folding downward around the center hinge) */}
            {isFlipping && (
              <span
                key={`top-${cell.flipId}`}
                className="split-flap-top-flap absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#162744] to-[#0d192c] z-10"
              >
                <span
                  className={`absolute inset-x-0 top-0 h-[200%] flex items-center justify-center font-mono font-extrabold ${fontSize} text-lime-brand tabular-nums`}
                >
                  {cell.prev}
                </span>
              </span>
            )}

            {/* 4. Animated BOTTOM flap (NEW char unfolding downward from the center hinge) */}
            {isFlipping && (
              <span
                key={`bot-${cell.flipId}`}
                className="split-flap-bottom-flap absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#0d192c] to-[#09111f] z-20"
              >
                <span
                  className={`absolute inset-x-0 bottom-0 h-[200%] flex items-center justify-center font-mono font-extrabold ${fontSize} text-lime-brand tabular-nums drop-shadow-[0_0_8px_rgba(163,230,53,0.3)]`}
                >
                  {cell.current}
                </span>
              </span>
            )}

            {/* Mechanical center hinge split bar & tiny side pins */}
            <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-px h-[1.5px] bg-[#030712]/95 shadow-[0_1px_0_rgba(255,255,255,0.08)] z-30" />
            <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 w-[2.5px] h-1.5 rounded-r bg-slate-500/45 z-30" />
            <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-[2.5px] h-1.5 rounded-l bg-slate-500/45 z-30" />
          </span>
        );
      })}
    </span>
  );
};
