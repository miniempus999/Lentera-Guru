import React, { useEffect, useRef, useState } from "react";

interface SplitFlapTextProps {
  text: string;
  className?: string;
}

const FLAP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomChar(): string {
  return FLAP_ALPHABET[Math.floor(Math.random() * FLAP_ALPHABET.length)];
}

/**
 * Mechanical split-flap headline board (like an airport departure board).
 * Each character flips through quick random glyphs in staggered waves
 * before locking into place whenever `text` changes or on mount.
 */
export const SplitFlapText: React.FC<SplitFlapTextProps> = ({ text, className = "" }) => {
  const chars = text.split("");
  const [displayChars, setDisplayChars] = useState<string[]>(chars);
  const [flippingIdx, setFlippingIdx] = useState<Record<number, number>>({});
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    // Clear any in-flight timers from previous token updates
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const target = text.split("");
    if (reducedMotion || target.length === 0) {
      setDisplayChars(target);
      setFlippingIdx({});
      return;
    }

    // Initialize length cleanly
    setDisplayChars((prev) =>
      target.map((ch, idx) => prev[idx] ?? (ch === " " || ch === "-" ? ch : randomChar()))
    );

    const nextTickBase = 48;
    const totalFlipsPerChar = 5;

    target.forEach((finalChar, idx) => {
      if (finalChar === " " || finalChar === "-") {
        setDisplayChars((prev) => {
          const copy = [...prev];
          copy[idx] = finalChar;
          return copy;
        });
        return;
      }

      const startDelay = idx * 55;
      for (let step = 1; step <= totalFlipsPerChar; step += 1) {
        const isLast = step === totalFlipsPerChar;
        const timerId = window.setTimeout(() => {
          setDisplayChars((prev) => {
            const copy = [...prev];
            copy[idx] = isLast ? finalChar : randomChar();
            return copy;
          });
          setFlippingIdx((prev) => ({
            ...prev,
            [idx]: Date.now() + step * 13 + idx,
          }));
        }, startDelay + step * nextTickBase);
        timersRef.current.push(timerId);
      }
    });

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [text]);

  return (
    <span
      role="text"
      aria-label={text}
      className={`inline-flex items-center gap-1 sm:gap-1.5 select-all ${className}`}
    >
      {chars.map((ch, idx) => {
        const shown = displayChars[idx] ?? ch;
        const flipKey = flippingIdx[idx] ?? 0;

        if (ch === " ") {
          return <span key={`sp-${idx}`} className="w-2 sm:w-3 inline-block" aria-hidden="true" />;
        }

        return (
          <span
            key={`tile-${idx}`}
            aria-hidden="true"
            className="split-flap-tile relative inline-flex items-center justify-center w-9 h-12 sm:w-11 sm:h-14 rounded-lg bg-[#0d1626] border border-sky-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_12px_rgba(0,0,0,0.45)] overflow-hidden"
          >
            {/* Subtle top-half glossy sheen */}
            <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.08] to-transparent" />

            {/* Flipping character glyph */}
            <span
              key={flipKey}
              className={`split-flap-glyph relative z-10 font-mono font-extrabold text-2xl sm:text-3xl leading-none text-lime-brand tabular-nums tracking-normal drop-shadow-[0_1px_8px_rgba(163,230,53,0.3)] ${
                flipKey > 0 ? "animate-split-flap" : ""
              }`}
            >
              {shown}
            </span>

            {/* Mechanical center hinge split line */}
            <span className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-px h-[1.5px] bg-[#040914]/90 shadow-[0_1px_0_rgba(255,255,255,0.06)] z-20" />
            {/* Tiny side hinge pins */}
            <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-1.5 rounded-r bg-slate-500/40 z-20" />
            <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-1.5 rounded-l bg-slate-500/40 z-20" />
          </span>
        );
      })}
    </span>
  );
};
