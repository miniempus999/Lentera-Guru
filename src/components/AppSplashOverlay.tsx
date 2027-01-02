import React, { useCallback, useEffect, useRef, useState } from "react";
import { SkipForward } from "lucide-react";
import { DEFAULT_BOOT_LOGO_URL, useBrandLogo } from "../utils/brandLogo";

const FIRST_SPLASH_SESSION_KEY = "lentera_first_splash_seen_v1";

function shouldSkipFirstSplash(): boolean {
  if (typeof window === "undefined") return true;
  try {
    if (window.sessionStorage.getItem(FIRST_SPLASH_SESSION_KEY) === "1") {
      return true;
    }
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.toLowerCase();
    // Keep student exam & direct game-join links completely instant
    if (
      params.has("exam") ||
      params.has("cbt") ||
      params.has("student") ||
      params.has("siswa") ||
      params.has("join") ||
      params.has("room") ||
      hash.includes("cbt") ||
      hash.includes("siswa") ||
      hash.includes("join")
    ) {
      return true;
    }
  } catch {
    return true;
  }
  return false;
}

function markFirstSplashSeen(): void {
  try {
    window.sessionStorage.setItem(FIRST_SPLASH_SESSION_KEY, "1");
  } catch {
    // Ignore storage errors safely
  }
}

export const AppSplashOverlay: React.FC = () => {
  const { splashVideoUrl, splashVideoLoaded } = useBrandLogo();
  const [eligible] = useState<boolean>(() => !shouldSkipFirstSplash());
  const [active, setActive] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const doneRef = useRef(false);

  const finishSplash = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    markFirstSplashSeen();
    setFadingOut(true);
    window.setTimeout(() => {
      setActive(false);
    }, 400);
  }, []);

  useEffect(() => {
    if (!eligible || !splashVideoLoaded) return;
    if (!splashVideoUrl) return;
    markFirstSplashSeen();
    setActive(true);
  }, [eligible, splashVideoLoaded, splashVideoUrl]);

  useEffect(() => {
    if (!active) return;
    const video = videoRef.current;
    const safetyTimer = window.setTimeout(() => {
      finishSplash();
    }, 13000);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (video) {
      video.muted = true;
      void video.play().catch(() => {
        finishSplash();
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        finishSplash();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(safetyTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [active, finishSplash]);

  if (!active || !splashVideoUrl) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembuka Lentera Guru"
      className={`fixed inset-0 z-[200] bg-[radial-gradient(circle_at_center,#3a0d15_0%,#1c060a_52%,#060d1e_100%)] flex flex-col items-center justify-center transition-opacity duration-400 ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <video
        ref={videoRef}
        src={splashVideoUrl}
        poster={DEFAULT_BOOT_LOGO_URL}
        muted
        playsInline
        preload="auto"
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration > 0) {
            setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
          }
        }}
        onEnded={finishSplash}
        onError={finishSplash}
        className="w-[min(600px,92vw)] max-h-[80vh] aspect-square object-contain rounded-2xl shadow-[0_0_80px_rgba(245,158,11,0.25)] ring-1 ring-amber-400/20 bg-[#1c060a]"
      />

      <button
        type="button"
        onClick={finishSplash}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 backdrop-blur-md transition cursor-pointer"
      >
        <span>Lewati</span>
        <SkipForward className="w-3.5 h-3.5" />
      </button>

      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[min(320px,78vw)] flex flex-col items-center gap-2">
        <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-lime-300 to-sky-300 transition-[width] duration-150 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="text-[11px] font-medium text-white/75 tracking-wide">
          Lentera Guru
        </div>
      </div>
    </div>
  );
};
