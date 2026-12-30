import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  GripHorizontal,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { MateriAvatarStyle } from "../types";
import { getTeacherAvatarMeta, TEACHER_AVATAR_LIST } from "../utils/teacherAvatars";
import { ChromaKeyVideoAvatar } from "./ChromaKeyVideoAvatar";

interface FloatingPresenterState {
  /** Horizontal pixel offset from container left */
  x: number;
  /** Vertical pixel offset from container top */
  y: number;
  /** Scale multiplier (0.45 - 1.85) */
  scale: number;
}

const BASE_WIDTH = 178;
const BASE_HEIGHT = 200;
const MIN_SCALE = 0.45;
const MAX_SCALE = 1.85;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getDefaultPos(boundsW: number, boundsH: number, scale: number): { x: number; y: number } {
  const w = BASE_WIDTH * scale;
  const h = BASE_HEIGHT * scale;
  // Place neatly near bottom-right above footer dock with breathing margin
  return {
    x: Math.max(12, boundsW - w - 20),
    y: Math.max(12, boundsH - h - 98),
  };
}

function loadSavedState(storageKey: string): FloatingPresenterState | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FloatingPresenterState>;
    if (
      typeof parsed.x === "number" &&
      Number.isFinite(parsed.x) &&
      typeof parsed.y === "number" &&
      Number.isFinite(parsed.y) &&
      typeof parsed.scale === "number" &&
      Number.isFinite(parsed.scale)
    ) {
      return {
        x: parsed.x,
        y: parsed.y,
        scale: clamp(parsed.scale, MIN_SCALE, MAX_SCALE),
      };
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function saveState(storageKey: string, state: FloatingPresenterState): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

interface FloatingTeacherPresenterProps {
  avatarStyle: MateriAvatarStyle;
  /** When true, character video plays automatically synced with AI speech */
  isTalking: boolean;
  /** Optional quick switcher callback */
  onChangeAvatar?: (style: MateriAvatarStyle) => void;
  /** Hide/minimize callback */
  onHide?: () => void;
  /** Storage key so Slide Presenter and Lab 3D keep independent positions/sizes */
  storageKey?: string;
  /** Default scale when user hasn't resized yet */
  defaultScale?: number;
  /** Whether to position fixed to viewport (true) or absolute inside parent container (false) */
  fixedToViewport?: boolean;
  /** Optional parent container ref when fixedToViewport is false */
  containerRef?: React.RefObject<HTMLElement | null>;
  /** Extra bottom clearance (px) when clamping to default bottom-right spot */
  bottomClearance?: number;
  /** Optional z-index class */
  zIndexClass?: string;
  /** When true, character starts animating immediately even without speech (e.g. hero preview) */
  autoPlayOnShow?: boolean;
}

export const FloatingTeacherPresenter: React.FC<FloatingTeacherPresenterProps> = ({
  avatarStyle,
  isTalking,
  onChangeAvatar,
  onHide,
  storageKey = "lentera_floating_guru_v1",
  defaultScale = 1.0,
  fixedToViewport = true,
  containerRef,
  bottomClearance = 98,
  zIndexClass = "z-40",
  autoPlayOnShow = false,
}) => {
  const meta = getTeacherAvatarMeta(avatarStyle);
  const [controlsPinned, setControlsPinned] = useState(false);
  const [manualAnimate, setManualAnimate] = useState(autoPlayOnShow);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const dragOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const resizeOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origScale: number;
  } | null>(null);

  const getBounds = useCallback(() => {
    if (!fixedToViewport && containerRef?.current) {
      return {
        w: containerRef.current.clientWidth || 640,
        h: containerRef.current.clientHeight || 480,
      };
    }
    return {
      w: typeof window !== "undefined" ? window.innerWidth : 1280,
      h: typeof window !== "undefined" ? window.innerHeight : 720,
    };
  }, [containerRef, fixedToViewport]);

  const clampPos = useCallback(
    (x: number, y: number, scale: number) => {
      const { w: bw, h: bh } = getBounds();
      const cw = BASE_WIDTH * scale;
      const ch = BASE_HEIGHT * scale;
      const minX = 4;
      const minY = 56;
      const maxX = Math.max(minX, bw - cw - 4);
      const maxY = Math.max(minY, bh - ch - 12);
      return {
        x: clamp(x, minX, maxX),
        y: clamp(y, minY, maxY),
      };
    },
    [getBounds]
  );

  const [state, setState] = useState<FloatingPresenterState>(() => {
    const saved = loadSavedState(storageKey);
    const { w, h } = getBounds();
    if (saved) {
      const s = clamp(saved.scale, MIN_SCALE, MAX_SCALE);
      const cw = BASE_WIDTH * s;
      const ch = BASE_HEIGHT * s;
      return {
        scale: s,
        x: clamp(saved.x, 4, Math.max(4, w - cw - 4)),
        y: clamp(saved.y, 56, Math.max(56, h - ch - 12)),
      };
    }
    const s = clamp(defaultScale, MIN_SCALE, MAX_SCALE);
    const def = getDefaultPos(w, h, s);
    return {
      scale: s,
      x: def.x,
      y: Math.max(56, h - BASE_HEIGHT * s - bottomClearance),
    };
  });

  // Re-clamp cleanly on viewport / container resize
  useEffect(() => {
    const handleResize = () => {
      setState((prev) => {
        const clamped = clampPos(prev.x, prev.y, prev.scale);
        if (clamped.x === prev.x && clamped.y === prev.y) return prev;
        return { ...prev, ...clamped };
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [clampPos]);

  // Persist user's preferred position & size
  useEffect(() => {
    saveState(storageKey, state);
  }, [state, storageKey]);

  const width = Math.round(BASE_WIDTH * state.scale);
  const height = Math.round(BASE_HEIGHT * state.scale);
  const shouldPlayVideo = isTalking || manualAnimate;

  const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button, input")) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOriginRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: state.x,
      origY: state.y,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleDragPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!origin || origin.pointerId !== e.pointerId) return;
    const dx = e.clientX - origin.startX;
    const dy = e.clientY - origin.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      origin.moved = true;
    }
    const clamped = clampPos(origin.origX + dx, origin.origY + dy, state.scale);
    setState((prev) => ({ ...prev, x: clamped.x, y: clamped.y }));
  };

  const handleDragPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!origin || origin.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    const wasMoved = origin.moved;
    dragOriginRef.current = null;
    setIsDragging(false);
    if (!wasMoved) {
      setControlsPinned((v) => !v);
    }
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeOriginRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origScale: state.scale,
    };
    setIsResizing(true);
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const origin = resizeOriginRef.current;
    if (!origin || origin.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - origin.startX;
    const dy = e.clientY - origin.startY;
    const delta = Math.max(dx, dy) / 170;
    const nextScale = clamp(origin.origScale + delta, MIN_SCALE, MAX_SCALE);
    const clamped = clampPos(state.x, state.y, nextScale);
    setState({ x: clamped.x, y: clamped.y, scale: nextScale });
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const origin = resizeOriginRef.current;
    if (!origin || origin.pointerId !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    resizeOriginRef.current = null;
    setIsResizing(false);
  };

  const adjustScale = (nextRaw: number) => {
    const nextScale = clamp(nextRaw, MIN_SCALE, MAX_SCALE);
    setState((prev) => {
      // Keep bottom-center anchored naturally when resizing via buttons/slider
      const oldW = BASE_WIDTH * prev.scale;
      const oldH = BASE_HEIGHT * prev.scale;
      const newW = BASE_WIDTH * nextScale;
      const newH = BASE_HEIGHT * nextScale;
      const nextX = prev.x + (oldW - newW) / 2;
      const nextY = prev.y + (oldH - newH);
      const clamped = clampPos(nextX, nextY, nextScale);
      return { x: clamped.x, y: clamped.y, scale: nextScale };
    });
  };

  const handleReset = () => {
    const { w, h } = getBounds();
    const s = clamp(defaultScale, MIN_SCALE, MAX_SCALE);
    const def = getDefaultPos(w, h, s);
    setState({
      scale: s,
      x: def.x,
      y: Math.max(56, h - BASE_HEIGHT * s - bottomClearance),
    });
  };

  const pct = Math.round(state.scale * 100);
  const posMode = fixedToViewport ? "fixed" : "absolute";

  return (
    <div
      style={{
        left: `${Math.round(state.x)}px`,
        top: `${Math.round(state.y)}px`,
        width: `${width}px`,
        height: `${height}px`,
        touchAction: "none",
      }}
      className={`${posMode} ${zIndexClass} group select-none ${
        isDragging ? "cursor-grabbing" : "cursor-grab"
      }`}
      onPointerDown={handleDragPointerDown}
      onPointerMove={handleDragPointerMove}
      onPointerUp={handleDragPointerUp}
      onPointerCancel={handleDragPointerUp}
      aria-label={`Karakter presenter ${meta.label} (bisa digeser dan diubah ukuran)`}
    >
      {/* Floating transparent chroma-key video character */}
      <div className="relative w-full h-full">
        <ChromaKeyVideoAvatar style={avatarStyle} playing={shouldPlayVideo} />

        {/* Subtle active speaking indicator ring at feet */}
        {isTalking && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-[56%] h-2.5 rounded-full bg-sky-400/35 blur-md animate-pulse"
          />
        )}

        {/* Compact Floating Toolbar (appears on hover, touch-tap, drag, or resize) */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 transition-all duration-200 ${
            state.y < 135
              ? "-bottom-2 translate-y-full"
              : "-top-2 -translate-y-full"
          } ${
            controlsPinned || isDragging || isResizing
              ? "opacity-100 pointer-events-auto scale-100"
              : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto scale-95 group-hover:scale-100"
          }`}
        >
          <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#09152b]/92 border border-white/20 text-white shadow-xl backdrop-blur-md whitespace-nowrap">
            <GripHorizontal className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="text-[10px] font-bold pr-1">{meta.label}</span>

            <button
              type="button"
              onClick={() => adjustScale(state.scale - 0.12)}
              disabled={state.scale <= MIN_SCALE + 0.01}
              title="Perkecil karakter"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-40 grid place-items-center transition"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-[10px] font-mono tabular-nums w-8 text-center text-amber-300">
              {pct}%
            </span>
            <button
              type="button"
              onClick={() => adjustScale(state.scale + 0.12)}
              disabled={state.scale >= MAX_SCALE - 0.01}
              title="Perbesar karakter"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-40 grid place-items-center transition"
            >
              <Plus className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={() => setManualAnimate((v) => !v)}
              title={manualAnimate ? "Hentikan gerakan preview" : "Gerakkan karakter"}
              className={`w-6 h-6 rounded-full grid place-items-center transition ${
                manualAnimate
                  ? "bg-emerald-500 text-white"
                  : "bg-white/10 hover:bg-white/25 text-white"
              }`}
            >
              {manualAnimate ? (
                <Pause className="w-3 h-3" />
              ) : (
                <Play className="w-3 h-3" />
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Kembalikan posisi & ukuran awal"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/25 grid place-items-center transition"
            >
              <RotateCcw className="w-3 h-3" />
            </button>

            {onHide && (
              <button
                type="button"
                onClick={onHide}
                title="Sembunyikan karakter"
                className="w-6 h-6 rounded-full bg-rose-500/80 hover:bg-rose-500 grid place-items-center transition"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Optional slider + quick avatar switcher row */}
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-[#09152b]/90 border border-white/15 text-white shadow-xl backdrop-blur-md">
            <input
              type="range"
              aria-label="Ukuran karakter guru"
              min={Math.round(MIN_SCALE * 100)}
              max={Math.round(MAX_SCALE * 100)}
              step={5}
              value={pct}
              onChange={(e) => adjustScale(Number(e.target.value) / 100)}
              className="w-20 h-1.5 accent-amber-400 cursor-pointer"
            />
            {onChangeAvatar && (
              <div className="flex items-center gap-1 pl-1 border-l border-white/15">
                {TEACHER_AVATAR_LIST.map((av) => {
                  const active = av.id === avatarStyle;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => onChangeAvatar(av.id)}
                      title={`Ganti ke ${av.label}`}
                      className={`h-6 px-2 rounded-full text-[10px] font-bold transition whitespace-nowrap ${
                        active
                          ? "bg-amber-400 text-[#09152b]"
                          : "bg-white/10 text-slate-200 hover:bg-white/20"
                      }`}
                    >
                      {av.shortLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom-right direct resize corner handle */}
        <button
          type="button"
          aria-label="Seret untuk ubah ukuran karakter guru"
          title="Seret sudut untuk memperbesar / memperkecil"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          onPointerCancel={handleResizePointerUp}
          style={{ touchAction: "none" }}
          className={`absolute bottom-0 right-0 w-7 h-7 rounded-full bg-amber-400 border-2 border-white text-[#09152b] shadow-lg grid place-items-center cursor-nwse-resize transition-opacity duration-200 ${
            controlsPinned || isDragging || isResizing
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto"
          }`}
        >
          <span className="text-[11px] font-black leading-none rotate-45">↔</span>
        </button>
      </div>
    </div>
  );
};
