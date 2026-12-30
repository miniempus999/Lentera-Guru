import React, { useCallback, useEffect, useRef, useState } from "react";
import { SkipForward, Volume2, VolumeX } from "lucide-react";

export const PJOK_INTRO_VIDEO_URL =
  "/assets/aistudio/kkg_pjok_sukomoro_2_bersih_d2a1db47.mp4";
const LEGACY_PJOK_INTRO_SESSION_KEY = "lentera_pjok_intro_seen_v1";

export function clearLegacyPjokIntroFlag(): void {
  try {
    sessionStorage.removeItem(LEGACY_PJOK_INTRO_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface PjokIntroOverlayProps {
  onDone: () => void;
}

export const PjokIntroOverlay: React.FC<PjokIntroOverlayProps> = ({ onDone }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ambientRef = useRef<HTMLVideoElement | null>(null);
  const doneCalledRef = useRef(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [muted, setMuted] = useState(false);
  const [autoplayMutedFallback, setAutoplayMutedFallback] = useState(false);
  const [progress, setProgress] = useState(0);

  const finishIntro = useCallback(() => {
    if (doneCalledRef.current) return;
    doneCalledRef.current = true;
    clearLegacyPjokIntroFlag();
    setFadingOut(true);
    window.setTimeout(() => {
      onDone();
    }, 450);
  }, [onDone]);

  useEffect(() => {
    const video = videoRef.current;
    const ambient = ambientRef.current;
    if (!video) return;

    const safetyMs = 15000;
    const safetyTimer = window.setTimeout(() => {
      finishIntro();
    }, safetyMs);

    const startAmbient = () => {
      if (!ambient) return;
      ambient.muted = true;
      void ambient.play().catch(() => {});
    };

    const startPlayback = async () => {
      try {
        video.muted = false;
        await video.play();
        setMuted(false);
        setAutoplayMutedFallback(false);
        startAmbient();
      } catch {
        try {
          video.muted = true;
          await video.play();
          setMuted(true);
          setAutoplayMutedFallback(true);
          startAmbient();
        } catch {
          finishIntro();
        }
      }
    };

    void startPlayback();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(safetyTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [finishIntro]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finishIntro]);

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !muted;
    video.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted) {
      setAutoplayMutedFallback(false);
      if (video.paused) {
        void video.play().catch(() => {});
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembuka Khusus PJOK KKG PJOK Kec. Sukomoro"
      className={`fixed inset-0 z-[120] overflow-hidden bg-[#060f22] transition-opacity duration-500 ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Full-viewport edge-to-edge ambient motion layer matching the embroidery video */}
      <video
        ref={ambientRef}
        src={PJOK_INTRO_VIDEO_URL}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-[26px] brightness-75 saturate-110"
      />

      {/* Main sharp full-height video feathered seamlessly into the full-bleed backdrop */}
      <div className="relative z-[2] w-full h-full flex items-center justify-center">
        <video
          ref={videoRef}
          src={PJOK_INTRO_VIDEO_URL}
          playsInline
          preload="auto"
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration > 0) {
              setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
            }
            const amb = ambientRef.current;
            if (amb && Math.abs(amb.currentTime - v.currentTime) > 0.25) {
              amb.currentTime = v.currentTime;
            }
          }}
          onEnded={finishIntro}
          onError={finishIntro}
          className="h-screen w-auto max-h-screen max-w-[100vw] object-contain [mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]"
        />
      </div>

      {/* Subtle top & bottom edge scrim so controls stay razor-readable */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-b from-black/45 via-transparent via-35% to-black/55"
      />

      {/* Minimal top header */}
      <div className="absolute top-0 inset-x-0 z-10 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="text-left leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
          <div className="text-xs sm:text-sm font-extrabold tracking-wide text-white">
            KKG PJOK Kec. Sukomoro
          </div>
          <div className="text-[11px] font-medium text-emerald-300">
            Memuat Ruang Guru PJOK…
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Aktifkan suara intro" : "Bisukan suara intro"}
            className="h-9 px-3 rounded-lg bg-black/35 hover:bg-black/55 border border-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 backdrop-blur-md transition whitespace-nowrap"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-amber-300" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-300" />
            )}
            <span className="hidden sm:inline">
              {muted ? (autoplayMutedFallback ? "Aktifkan Suara" : "Suara Mati") : "Suara Aktif"}
            </span>
          </button>

          <button
            type="button"
            onClick={finishIntro}
            className="h-9 px-3.5 rounded-lg bg-black/35 hover:bg-black/55 border border-white/25 text-xs font-bold text-white inline-flex items-center gap-1.5 backdrop-blur-md transition whitespace-nowrap"
          >
            <span>Lewati</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sleek bottom progress bar */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 w-[min(420px,82vw)] flex flex-col items-center gap-2">
        <div className="w-full h-1 rounded-full bg-white/18 overflow-hidden backdrop-blur-sm">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-400 to-amber-300 transition-[width] duration-150 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="text-[11px] font-medium text-white/90 tracking-wide drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)]">
          Media Pembelajaran PJOK Terpadu
        </div>
      </div>
    </div>
  );
};
